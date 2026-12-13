import { before, after, beforeEach, test } from 'node:test'
import assert from 'node:assert/strict'
import { createServer, type Server } from 'node:http'
import { createApp, toNodeListener } from 'h3'
import bcrypt from 'bcryptjs'
import { randomUUID } from 'node:crypto'
import { testDatabase } from './helpers'
import { createBackend } from '../server/lib/api'
import { hash } from '../server/lib/core'
import type { Database } from '../server/lib/db'

let db: Database, server: Server, base: string
let admin: string, staff: string, retailer: string, other: string, product: string
const token = { admin:'a'.repeat(43), staff:'s'.repeat(43), retailer:'r'.repeat(43), other:'o'.repeat(43) }
type Role = keyof typeof token
async function api(method: string, path: string, role?: Role, body?: any, key = randomUUID(), extra: Record<string,string> = {}) {
  const response = await fetch(base+'/api'+path,{ method, headers:{ ...(role ? { Authorization:'Bearer '+token[role] } : {}), ...(body !== undefined ? { 'Content-Type':'application/json' } : {}), 'Idempotency-Key':key,...extra }, ...(body !== undefined ? { body:JSON.stringify(body) } : {}) })
  return { status:response.status, body:await response.json() as any, headers:response.headers }
}
async function ok(method: string, path: string, role?: Role, body?: any, key?: string) {
  const r = await api(method,path,role,body,key)
  assert.equal(r.status,200,JSON.stringify(r.body))
  assert.ok(r.body.request_id)
  return r.body.data
}
async function order(quantity = 4) { return ok('POST','/orders','retailer',{ items:[{ product_id:product,quantity }] }) }
async function confirm(orderId: string) { return ok('POST',`/orders/${orderId}/confirm`,'staff',{}) }
async function complete(orderId: string, paid = 0, empty = 3, key?: string) { return ok('POST',`/orders/${orderId}/complete`,'staff',{ payment_type:'BON',amount_paid:paid,returns:[{ product_id:product,empty_returned:empty }] },key) }
async function stock() { return (await ok('GET','/inventory','admin')).items[0] }

before(async () => {
  db = await testDatabase()
  const app = createApp().use(createBackend(db,{ appOrigin:'http://localhost:3000',sessionHours:12,secureCookies:false,demoLogin:true }))
  server = createServer(toNodeListener(app))
  await new Promise<void>(resolve => server.listen(0,'127.0.0.1',resolve))
  base = 'http://127.0.0.1:'+(server.address() as { port:number }).port
})
after(async () => {
  if (server) { server.closeAllConnections(); await new Promise<void>((resolve,reject) => server.close(e => e ? reject(e) : resolve())) }
  await db?.close()
})
beforeEach(async () => {
  await db.query('TRUNCATE users,products,auth_limits CASCADE')
  const passwordHash = await bcrypt.hash('password-uji-123',4)
  const ids: string[] = []
  for (const [name,role] of [['admin','admin'],['staff','karyawan'],['retailer','pengecer'],['other','pengecer']] as const) {
    const userId = randomUUID(); ids.push(userId)
    await db.query("INSERT INTO users (id,username,password_hash,name,contact,role,status) VALUES ($1,$2,$3,$2,'0812345678',$4,'ACTIVE')",[userId,name,passwordHash,role])
    await db.query("INSERT INTO sessions (token_hash,user_id,expires_at) VALUES ($1,$2,now()+interval '1 day')",[hash(token[name]),userId])
  }
  ;[admin,staff,retailer,other] = ids as [string,string,string,string]
  product = (await ok('POST','/products','admin',{ name:'LPG 3 kg',size_kg:3,price:50000,minimum_stock:5 })).id
  await ok('POST','/stock-adjustments','admin',{ product_id:product,full_delta:12,empty_delta:15,reason:'Saldo pembukaan terverifikasi' })
})

test('login, kredensial salah, logout, kedaluwarsa dan pembatasan akses',async () => {
  assert.equal((await api('GET','/inventory')).status,401)
  assert.equal((await api('GET','/inventory','retailer')).status,403)
  assert.equal((await api('POST','/auth/login',undefined,{ identity:'admin',password:'salah' })).status,401)
  const login = await ok('POST','/auth/login',undefined,{ identity:'admin',password:'password-uji-123' })
  const headers = { Authorization:'Bearer '+login.token }
  assert.equal((await api('GET','/auth/me',undefined,undefined,undefined,headers)).status,200)
  await api('POST','/auth/logout',undefined,{},undefined,headers)
  assert.equal((await api('GET','/auth/me',undefined,undefined,undefined,headers)).status,401)
  await db.query("UPDATE sessions SET expires_at=now()-interval '1 minute' WHERE user_id=$1",[retailer])
  assert.equal((await api('GET','/auth/me','retailer')).status,401)
})
test('registrasi pending, approval dan penolakan beralasan; payload identitas ekstra ditolak',async () => {
  const payload = { username:'warung_baru',password:'aman-password-123',password_confirmation:'aman-password-123',name:'Warung Baru',contact:'08123456789' }
  const registered = await ok('POST','/retailer-registrations',undefined,payload)
  assert.equal(registered.user.status,'PENDING')
  assert.equal((await api('POST','/auth/login',undefined,{ identity:payload.username,password:payload.password })).status,401)
  assert.equal((await ok('GET','/retailers/pending','admin')).items.length,1)
  await ok('PATCH',`/retailers/${registered.user.id}/approval`,'admin',{ approved:true })
  assert.ok((await ok('POST','/auth/login',undefined,{ identity:payload.username,password:payload.password })).token)
  assert.equal((await api('POST','/retailer-registrations',undefined,{ ...payload,username:'extra_identity',nik:'123' })).status,422)
  const next = await ok('POST','/retailer-registrations',undefined,{ ...payload,username:'ditolak' })
  assert.equal((await api('PATCH',`/retailers/${next.user.id}/approval`,'admin',{ approved:false })).status,422)
  assert.equal((await ok('PATCH',`/retailers/${next.user.id}/approval`,'admin',{ approved:false,reason:'Kontak usaha belum terverifikasi' })).status,'REJECTED')
})
test('pasokan penuh/kosong terpisah dan rollback seluruh item jika salah satu gagal',async () => {
  await ok('POST','/stock-receipts','staff',{ items:[{ product_id:product,full_received:20,empty_sent:10 }],reason:'Pasokan agen' })
  assert.equal((await stock()).full_qty,32)
  assert.equal((await stock()).empty_qty,5)
  const failed = await api('POST','/stock-receipts','staff',{ items:[{ product_id:product,full_received:20,empty_sent:6 }],reason:'Pasokan gagal' })
  assert.equal(failed.status,409)
  assert.equal((await stock()).full_qty,32)
  const second = (await ok('POST','/products','admin',{ name:'Bright Gas',size_kg:12,price:100000 })).id
  assert.equal((await api('POST','/stock-receipts','staff',{ items:[{ product_id:product,full_received:10,empty_sent:0 },{ product_id:second,full_received:10,empty_sent:1 }],reason:'Harus batal seluruhnya' })).status,409)
  assert.equal((await db.query('SELECT full_qty FROM inventory WHERE product_id=$1',[product])).rows[0]!.full_qty,32)
})
test('admin membuat akun aktif; patch produk mempertahankan field yang tidak dikirim',async () => {
  const created = await ok('POST','/retailers','admin',{ username:'warung_admin',name:'Warung Admin',contact:'081222334455',password:'password-baru-123' })
  assert.equal(created.status,'ACTIVE')
  assert.equal(created.role,'pengecer')
  assert.ok(!('password_hash' in created))
  assert.ok((await ok('POST','/auth/login',undefined,{ identity:'warung_admin',password:'password-baru-123' })).token)
  const employee = await ok('POST','/staff','admin',{ username:'petugas_baru',name:'Petugas Baru',contact:'081222334456',password:'password-baru-123' })
  assert.equal(employee.role,'karyawan')
  await ok('PATCH','/products/'+product,'admin',{ active:false,minimum_stock:9 })
  const updated = await ok('PATCH','/products/'+product,'admin',{ price:60000 })
  assert.equal(updated.active,false)
  assert.equal(updated.minimum_stock,9)
  assert.equal((await ok('GET','/products','retailer')).items.length,0)
  assert.equal((await api('POST','/orders','retailer',{ items:[{ product_id:product,quantity:1 }] })).status,409)
  assert.equal((await api('POST','/retailers','admin',{ username:'salah_role',name:'Salah Role',contact:'081222334456',password:'password-baru-123',role:'admin' })).status,422)
})
test('multi-produk: kegagalan konfirmasi tidak menyisakan reservasi parsial',async () => {
  const second = (await ok('POST','/products','admin',{ name:'Bright Gas 12 kg',size_kg:12,price:150000 })).id
  await ok('POST','/stock-adjustments','admin',{ product_id:second,full_delta:2,empty_delta:0,reason:'Pembukaan stok kedua' })
  const a = await ok('POST','/orders','retailer',{ items:[{ product_id:product,quantity:4 },{ product_id:second,quantity:2 }] })
  await ok('POST','/sales/direct','staff',{ items:[{ product_id:second,quantity:1,empty_returned:0 }],amount_paid:150000 })
  assert.equal((await api('POST',`/orders/${a.id}/confirm`,'staff',{})).status,409)
  const stock = (await db.query('SELECT reserved_qty FROM inventory')).rows
  assert.ok(stock.every(s => s.reserved_qty === 0))
  assert.equal((await ok('GET','/orders/'+a.id,'admin')).status,'MENUNGGU_KONFIRMASI')
})
test('validasi stok/kuantitas, order belum mereservasi, idempotensi order',async () => {
  for (const quantity of [0,-1,1.5,13]) assert.ok((await api('POST','/orders','retailer',{ items:[{ product_id:product,quantity }] })).status >= 400)
  const key = randomUUID(), body = { items:[{ product_id:product,quantity:4 }] }
  const a = await ok('POST','/orders','retailer',body,key)
  const b = await ok('POST','/orders','retailer',body,key)
  assert.equal(a.id,b.id)
  assert.equal(a.status,'MENUNGGU_KONFIRMASI')
  assert.equal((await stock()).reserved_qty,0)
  assert.equal((await api('POST','/orders','retailer',{ items:[{ product_id:product,quantity:3 }] },key)).status,409)
  const noKey = await api('POST','/orders','retailer',body,undefined,{ 'Idempotency-Key':'' })
  assert.equal(noKey.status,422)
})
test('reservasi, pembatalan, penolakan dan batas status terminal',async () => {
  const a = await order(); await confirm(a.id)
  assert.equal((await stock()).full_qty,12)
  assert.equal((await stock()).reserved_qty,4)
  assert.equal((await api('POST',`/orders/${a.id}/reject`,'staff',{ reason:'Tidak sah' })).status,409)
  await ok('POST',`/orders/${a.id}/cancel`,'staff',{ reason:'Pengecer membatalkan' })
  assert.equal((await stock()).reserved_qty,0)
  assert.equal((await api('POST',`/orders/${a.id}/confirm`,'staff',{})).status,409)
  const b = await order()
  await ok('POST',`/orders/${b.id}/reject`,'staff',{ reason:'Tidak dapat dipenuhi' })
  assert.equal((await stock()).reserved_qty,0)
  assert.equal((await db.query('SELECT count(*)::int AS n FROM sales')).rows[0]!.n,0)
})
test('serah-terima sekali, kosong aktual, snapshot harga, bon dan cicilan hingga lunas',async () => {
  const a = await order(); await confirm(a.id)
  await ok('PATCH','/products/'+product,'admin',{ price:90000,name:'Nama baru' })
  const key = randomUUID()
  const sale = await complete(a.id,50000,3,key)
  assert.equal(sale.total,200000)
  assert.equal(sale.items[0].product_name,'LPG 3 kg')
  assert.equal(sale.balance,150000)
  assert.equal(sale.payment_status,'DIBAYAR_SEBAGIAN')
  assert.equal(sale.payments.length,1)
  assert.equal((await stock()).full_qty,8)
  assert.equal((await stock()).empty_qty,18)
  assert.equal((await stock()).reserved_qty,0)
  assert.equal((await complete(a.id,50000,3,key)).id,sale.id)
  assert.equal((await api('POST',`/orders/${a.id}/complete`,'staff',{ payment_type:'BON',amount_paid:0,returns:[{ product_id:product,empty_returned:3 }] })).status,409)
  const payKey = randomUUID()
  const paid = await ok('POST',`/sales/${sale.id}/payments`,'staff',{ amount:150000 },payKey)
  assert.equal(paid.sale.balance,0)
  assert.equal(paid.sale.payment_status,'LUNAS')
  assert.equal(paid.sale.payments.length,2)
  assert.equal((await ok('POST',`/sales/${sale.id}/payments`,'staff',{ amount:150000 },payKey)).payment.id,paid.payment.id)
})
test('bayar negatif, berlebih, tunai tidak penuh dan return tidak lengkap dibatalkan',async () => {
  const a = await order(); await confirm(a.id)
  assert.equal((await api('POST',`/orders/${a.id}/complete`,'staff',{ payment_type:'TUNAI',amount_paid:10,returns:[{ product_id:product,empty_returned:0 }] })).status,422)
  assert.equal((await api('POST',`/orders/${a.id}/complete`,'staff',{ payment_type:'BON',amount_paid:0,returns:[] })).status,422)
  assert.equal((await stock()).reserved_qty,4)
  assert.equal((await db.query('SELECT count(*)::int AS n FROM sales')).rows[0]!.n,0)
  const sale = await complete(a.id)
  for (const amount of [-1,0,200001]) assert.equal((await api('POST',`/sales/${sale.id}/payments`,'staff',{ amount })).status,422)
  assert.equal((await ok('GET',`/sales/${sale.id}`,'staff')).balance,200000)
})
test('penjualan langsung tunai dan stok reserved tidak dapat dijual',async () => {
  const a = await order(10); await confirm(a.id)
  const body = { items:[{ product_id:product,quantity:2,empty_returned:1 }],amount_paid:100000 }
  const key = randomUUID()
  const sale = await ok('POST','/sales/direct','staff',body,key)
  assert.equal(sale.retailer_id,null)
  assert.equal(sale.balance,0)
  assert.equal(sale.payment_status,'LUNAS')
  assert.equal((await ok('POST','/sales/direct','staff',body,key)).id,sale.id)
  assert.equal((await stock()).full_qty,10)
  assert.equal((await stock()).empty_qty,16)
  assert.equal((await api('POST','/sales/direct','staff',body)).status,409)
})
test('aksesoris tanpa ukuran kg dapat dipesan dan diserahkan tanpa tabung kosong',async () => {
  const accessory = (await ok('POST','/products','admin',{ name:'Regulator LPG',size_kg:null,price:25000,minimum_stock:1 })).id
  await ok('POST','/stock-adjustments','admin',{ product_id:accessory,full_delta:5,empty_delta:0,reason:'Stok aksesoris' })
  const a = await ok('POST','/orders','retailer',{ items:[{ product_id:accessory,quantity:2 }] })
  await confirm(a.id)
  await ok('POST',`/orders/${a.id}/complete`,'staff',{ payment_type:'BON',amount_paid:0,returns:[{ product_id:accessory,empty_returned:0 }] })
  const row = (await ok('GET','/inventory','admin')).items.find((x: any) => x.id === accessory)
  assert.equal(row.full_qty,3)
  assert.equal(row.empty_qty,0)
})
test('hak akses karyawan, isolasi pengecer dan laporan agregat admin',async () => {
  const a = await order(); await confirm(a.id); const sale = await complete(a.id)
  for (const path of [`/orders/${a.id}`,`/sales/${sale.id}`,`/receivables/${sale.id}`]) assert.equal((await api('GET',path,'other')).status,404)
  assert.equal((await ok('GET','/my/transactions','other')).items.length,0)
  assert.equal((await api('GET','/my/transactions?retailer_id='+retailer,'other')).status,403)
  for (const path of ['/dashboard','/reports/sales','/reports/stock','/reports/receivables','/audit-logs','/receivables']) assert.equal((await api('GET',path,'staff')).status,403)
  assert.equal((await ok('GET','/receivables?retailer_id='+retailer,'staff')).items.length,1)
  assert.equal((await api('GET','/receivables?q=SAL','staff')).status,403)
  assert.equal((await ok('GET','/receivables?q='+sale.number,'staff')).items.length,1)
  assert.ok(!('balance' in (await ok('GET','/sales','staff')).items[0]))
  assert.equal((await api('PATCH','/products/'+product,'staff',{ price:1 })).status,403)
  assert.equal((await api('POST','/stock-adjustments','staff',{ product_id:product,full_delta:1,empty_delta:0,reason:'Tidak berizin' })).status,403)
  assert.equal((await api('POST','/staff','retailer',{ username:'palsu' })).status,403)
})
test('stok minimum, koreksi berjejak dan tidak boleh kurang dari reservasi',async () => {
  const a = await order(8); await confirm(a.id)
  assert.equal((await stock()).low_stock,true)
  await ok('POST','/stock-adjustments','admin',{ product_id:product,full_delta:1,empty_delta:0,reason:'Selisih fisik terverifikasi' })
  assert.equal((await stock()).low_stock,false)
  assert.equal((await api('POST','/stock-adjustments','admin',{ product_id:product,full_delta:-6,empty_delta:0,reason:'Melebihi alokasi' })).status,409)
  const logs = await ok('GET','/stock-movements?type=ADJUSTMENT','admin')
  assert.equal(logs.items.length,2)
  assert.ok(logs.items.every((x: any) => x.actor_id === admin && x.reason && x.after_full>=0))
})
test('dashboard/laporan penjualan, stok dan piutang sesuai sumber; periode Jakarta dan pagination',async () => {
  const a = await order(); await confirm(a.id); const sale = await complete(a.id,50000)
  const dash = await ok('GET','/dashboard','admin')
  assert.equal(dash.sales_today,'200000')
  assert.equal(dash.cash_received_today,'50000')
  assert.equal(dash.total_receivables,'150000')
  const report = await ok('GET','/reports/receivables','admin')
  assert.deepEqual(report.summary,{ principal:'200000',paid:'50000',balance:'150000' })
  const sales = await ok('GET','/reports/sales?product_id='+product,'admin')
  assert.equal(sales.summary.total_sales,'200000')
  assert.equal(sales.summary.cash_received_in_period,'50000')
  assert.equal((await ok('GET','/reports/stock?product_id='+product,'admin')).summary[0].full_change,'8')
  assert.equal((await ok('GET','/reports/sales?from=2000-01-01&to=2000-01-31','admin')).summary.total_sales,'0')
  assert.equal((await api('GET','/reports/sales?from=2026-03-02&to=2026-03-01','admin')).status,422)
  assert.equal((await ok('GET','/audit-logs?limit=1','admin')).items.length,1)
  // UTC 18:00 is the next day in Jakarta.
  await db.query("UPDATE sales SET created_at='2026-10-01T18:00:00Z' WHERE id=$1",[sale.id])
  assert.equal((await ok('GET','/reports/sales?from=2026-10-02&to=2026-10-02','admin')).summary.total_sales,'200000')
  assert.equal((await ok('GET','/reports/sales?from=2026-10-01&to=2026-10-01','admin')).summary.total_sales,'0')
})
test('akun nonaktif membatalkan sesi lama, reset akses dan ubah password',async () => {
  await ok('PATCH','/retailers/'+retailer,'admin',{ status:'INACTIVE' })
  assert.equal((await api('GET','/auth/me','retailer')).status,401)
  await ok('PATCH','/retailers/'+retailer,'admin',{ status:'ACTIVE' })
  assert.equal((await api('GET','/auth/me','retailer')).status,401)
  await ok('POST','/staff/'+staff+'/reset-password','admin',{ password:'baru-password-123' })
  assert.equal((await api('GET','/auth/me','staff')).status,401)
  await ok('POST','/auth/change-password','other',{ current_password:'password-uji-123',new_password:'ubah-password-123' })
  assert.equal((await api('GET','/auth/me','other')).status,401)
  assert.ok((await ok('POST','/auth/login',undefined,{ identity:'other',password:'ubah-password-123' })).token)
})
test('rekonsiliasi piutang dua pengecer dan filter pembayaran/transaksi',async () => {
  const first = await order(4); await confirm(first.id); const saleA = await complete(first.id,50000)
  const second = await ok('POST','/orders','other',{ items:[{ product_id:product,quantity:2 }] })
  await confirm(second.id); const saleB = await complete(second.id,0)
  await ok('POST',`/sales/${saleB.id}/payments`,'staff',{ amount:25000 })
  const report = await ok('GET','/reports/receivables','admin')
  assert.equal(report.items.length,2)
  assert.deepEqual(report.summary,{ principal:'300000',paid:'75000',balance:'225000' })
  const filtered = await ok('GET','/reports/receivables?retailer_id='+other,'admin')
  assert.deepEqual(filtered.summary,{ principal:'100000',paid:'25000',balance:'75000' })
  assert.equal((await ok('GET','/payments?retailer_id='+retailer,'admin')).items[0].sale_id,saleA.id)
  assert.equal((await ok('GET','/payments','other')).items.length,1)
  assert.equal((await ok('GET','/sales?payment_status=BELUM_DIBAYAR','admin')).items.length,0)
  assert.equal((await ok('GET','/orders?q='+first.number,'admin')).items.length,1)
  assert.equal((await api('POST','/sales/direct','staff',{ items:[{ product_id:product,quantity:1,empty_returned:0 }],amount_paid:50000,ktp:'tidak-disimpan' })).status,422)
})
test('CSRF cookie, JSON rusak, field ekstra, batas login, dan log bebas kredensial',async () => {
  assert.equal((await api('POST','/auth/logout',undefined,{},undefined,{ Cookie:'lpg_session='+token.other,Origin:'http://jahat.example' })).status,403)
  const malformed = await fetch(base+'/api/auth/login',{ method:'POST',headers:{ 'Content-Type':'application/json' },body:'{rusak' })
  assert.equal(malformed.status,400)
  for (let n=0;n<10;n++) await api('POST','/auth/login',undefined,{ identity:'unknown',password:'salah' })
  assert.equal((await api('POST','/auth/login',undefined,{ identity:'unknown',password:'salah' })).status,429)
  const audits = JSON.stringify((await ok('GET','/audit-logs','admin')).items)
  assert.ok(!audits.includes('password_hash') && !audits.includes('password-uji') && !audits.includes(token.admin))
})
test('TC-02 keamanan data silang pengecer: ID milik pengecer lain ditolak',async () => {
  const a = await order(2)
  await confirm(a.id)
  const sale = await complete(a.id,100000)
  for (const path of [`/orders/${a.id}`,`/sales/${sale.id}`,`/receivables/${sale.id}`]) {
    const denied = await api('GET',path,'other')
    assert.ok(denied.status === 403 || denied.status === 404, `status ${denied.status}`)
    assert.ok(!JSON.stringify(denied.body).includes(sale.number))
  }
  assert.equal((await ok('GET','/my/transactions','other')).items.length,0)
  assert.equal((await api('GET','/my/transactions?retailer_id='+retailer,'other')).status,403)
})
test('TC-03 stok penuh dan kosong disajikan sebagai angka terpisah',async () => {
  await ok('POST','/stock-adjustments','admin',{ product_id:product,full_delta:0,empty_delta:-7,reason:'Penyesuaian kosong menjadi 8' })
  const s = await stock()
  assert.equal(s.full_qty,12)
  assert.equal(s.empty_qty,8)
  assert.notEqual(s.full_qty,s.empty_qty)
})
test('TC-04 pasokan agen memperbarui saldo penuh/kosong dan mencatat riwayat',async () => {
  const before = await stock()
  assert.deepEqual([before.full_qty,before.empty_qty],[12,15])
  await ok('POST','/stock-receipts','staff',{ items:[{ product_id:product,full_received:20,empty_sent:10 }],reason:'Truk agen datang' })
  const after = await stock()
  assert.equal(after.full_qty,32)
  assert.equal(after.empty_qty,5)
  const logs = await ok('GET','/stock-movements?type=RECEIPT','admin')
  assert.equal(logs.items.length,1)
  assert.equal(logs.items[0].reason,'Truk agen datang')
  assert.ok(logs.items[0].created_at)
})
test('TC-05 katalog menolak pesanan melebihi stok tersedia',async () => {
  await ok('POST','/stock-adjustments','admin',{ product_id:product,full_delta:-7,empty_delta:0,reason:'Sisa stok 5' })
  assert.equal((await ok('GET','/products','retailer')).items[0].available_qty,5)
  const rejected = await api('POST','/orders','retailer',{ items:[{ product_id:product,quantity:7 }] })
  assert.equal(rejected.status,409)
  assert.match(rejected.body.error.message,/melebihi stok tersedia/)
  assert.equal((await db.query('SELECT count(*)::int AS n FROM orders')).rows[0]!.n,0)
})
test('TC-06 pesanan valid tersimpan dengan nomor unik berstatus menunggu konfirmasi',async () => {
  await ok('POST','/stock-adjustments','admin',{ product_id:product,full_delta:-2,empty_delta:0,reason:'Stok awal 10' })
  const a = await order(4)
  assert.match(a.number,/^ORD-[A-F0-9-]{36}$/)
  assert.equal(a.status,'MENUNGGU_KONFIRMASI')
  assert.equal(a.total,200000)
  const b = await order(2)
  assert.notEqual(a.number,b.number)
  assert.equal((await stock()).reserved_qty,0)
})
test('TC-07 konfirmasi menyisihkan stok tanpa mengubah stok fisik',async () => {
  await ok('POST','/stock-adjustments','admin',{ product_id:product,full_delta:-2,empty_delta:0,reason:'Stok awal 10' })
  const a = await order(4)
  assert.equal((await ok('GET','/products','retailer')).items[0].available_qty,10)
  await confirm(a.id)
  const s = await stock()
  assert.equal(s.full_qty,10)
  assert.equal(s.reserved_qty,4)
  assert.equal((await ok('GET','/products','retailer')).items[0].available_qty,6)
  assert.equal((await ok('GET','/orders/'+a.id,'admin')).status,'DIKONFIRMASI')
})
test('TC-08 penolakan pesanan menyimpan alasan dan tidak mengubah ketersediaan',async () => {
  await ok('POST','/stock-adjustments','admin',{ product_id:product,full_delta:-2,empty_delta:0,reason:'Stok awal 10' })
  const a = await order(3)
  const rejected = await ok('POST',`/orders/${a.id}/reject`,'staff',{ reason:'Stok dialokasikan untuk pesanan lain' })
  assert.equal(rejected.status,'DITOLAK')
  assert.ok(rejected.history.some(h => h.status === 'DITOLAK' && h.reason === 'Stok dialokasikan untuk pesanan lain'))
  assert.equal((await ok('GET','/products','retailer')).items[0].available_qty,10)
})
test('TC-09 penjualan langsung mengurangi tabung penuh dan menambah kosong',async () => {
  await ok('POST','/stock-adjustments','admin',{ product_id:product,full_delta:-2,empty_delta:-15,reason:'Stok awal 10 penuh, 0 kosong' })
  const sale = await ok('POST','/sales/direct','staff',{ items:[{ product_id:product,quantity:2,empty_returned:2 }],amount_paid:100000 })
  assert.equal(sale.total,100000)
  assert.equal(sale.items[0].empty_returned,2)
  const s = await stock()
  assert.equal(s.full_qty,8)
  assert.equal(s.empty_qty,2)
  assert.equal((await db.query('SELECT count(*)::int AS n FROM sales')).rows[0]!.n,1)
})
test('TC-10 serah-terima tanpa pembayaran mencatat piutang penuh',async () => {
  const a = await order(4)
  await confirm(a.id)
  const sale = await complete(a.id,0,0)
  assert.equal(sale.total,200000)
  assert.equal(sale.paid,0)
  assert.equal(sale.balance,200000)
  assert.equal(sale.payment_status,'BELUM_DIBAYAR')
  assert.equal(sale.retailer_id,retailer)
  const receivables = await ok('GET','/receivables','admin')
  assert.equal(receivables.items.reduce((sum: number,r: any) => sum+r.balance,0),200000)
})
test('TC-11 pembayaran sebagian memperbarui sisa piutang',async () => {
  const a = await order(4)
  await confirm(a.id)
  const sale = await complete(a.id,50000)
  assert.equal(sale.total,200000)
  assert.equal(sale.balance,150000)
  assert.equal(sale.payment_status,'DIBAYAR_SEBAGIAN')
})
test('TC-13 klik ganda menyelesaikan pesanan hanya sekali',async () => {
  const a = await order(4)
  await confirm(a.id)
  const key = randomUUID()
  const body = { payment_type:'BON',amount_paid:0,returns:[{ product_id:product,empty_returned:0 }] }
  const first = await api('POST',`/orders/${a.id}/complete`,'staff',body,key)
  const retry = await api('POST',`/orders/${a.id}/complete`,'staff',body,key)
  assert.equal(first.status,200)
  assert.equal(retry.status,200)
  assert.equal(first.body.data.id,retry.body.data.id)
  assert.equal((await db.query('SELECT count(*)::int AS n FROM sales')).rows[0]!.n,1)
  assert.equal((await stock()).full_qty,8)
  assert.equal((await stock()).reserved_qty,0)
  assert.equal((await api('POST',`/orders/${a.id}/complete`,'staff',body)).status,409)
})
test('PATCH profil sendiri dan daftar pesanan memuat nama pengecer, item, dan histori',async () => {
  const meBefore = await ok('GET','/auth/me','admin')
  const updated = await ok('PATCH','/auth/me','admin',{ name:'Admin Uji Profil',contact:'081234567899',business_name:'Pangkalan Uji',email:'admin-uji@example.test' })
  assert.equal(updated.id,meBefore.id)
  assert.equal(updated.name,'Admin Uji Profil')
  assert.equal((await ok('GET','/auth/me','admin')).contact,'081234567899')

  const submitted = await order(2)
  const list = await ok('GET','/orders?limit=100','admin')
  const listed = list.items.find((item: any) => item.id === submitted.id)
  assert.equal(listed.retailer_name,'retailer')
  assert.equal(listed.items[0].product_name,'LPG 3 kg')
  assert.ok(Array.isArray(listed.history))
})
test('demo-roles dan demo-login membuat sesi aktif, audit tercatat, dan 404 jika flag nonaktif',async () => {
  const rolesData = await ok('GET','/auth/demo-roles')
  assert.deepEqual(rolesData.roles,['admin','karyawan','pengecer'])

  const demoRes = await api('POST','/auth/demo-login',undefined,{ role:'karyawan' })
  assert.equal(demoRes.status,200)
  assert.equal(demoRes.body.data.user.role,'karyawan')
  assert.ok(demoRes.body.data.token)
  const setCookie = demoRes.headers.get('set-cookie')
  assert.ok(setCookie && setCookie.includes('lpg_session='))

  const meRes = await api('GET','/auth/me',undefined,undefined,undefined,{ Authorization:'Bearer '+demoRes.body.data.token })
  assert.equal(meRes.status,200)
  assert.equal(meRes.body.data.role,'karyawan')

  assert.equal((await api('POST','/auth/demo-login',undefined,{ role:'superadmin' })).status,422)

  const disabledBackend = createBackend(db,{ appOrigin:'http://localhost:3000',sessionHours:12,secureCookies:false,demoLogin:false })
  const disabledApp = createApp().use(disabledBackend)
  const disabledServer = createServer(toNodeListener(disabledApp))
  await new Promise<void>(resolve => disabledServer.listen(0,'127.0.0.1',resolve))
  const disabledBase = 'http://127.0.0.1:'+(disabledServer.address() as { port:number }).port
  try {
    const r1 = await fetch(disabledBase+'/api/auth/demo-roles')
    assert.equal(r1.status,404)
    const r2 = await fetch(disabledBase+'/api/auth/demo-login',{ method:'POST',headers:{ 'Content-Type':'application/json' },body:JSON.stringify({ role:'admin' }) })
    assert.equal(r2.status,404)
  } finally {
    disabledServer.closeAllConnections()
    await new Promise<void>(resolve => disabledServer.close(() => resolve()))
  }
})
test('ulasan hanya setelah pesanan selesai, satu per produk, dan ringkasan dihitung',async () => {
  const path = `/products/${product}/reviews`
  assert.equal((await api('POST',path,'retailer',{ rating:5,comment:'Bagus' })).status,403)
  assert.equal((await api('POST',path,'staff',{ rating:5,comment:'Bagus' })).status,403)
  const empty = await ok('GET',path)
  assert.equal(empty.summary.total,0)
  assert.equal(empty.can_review,false)

  const a = await order(); await confirm(a.id); await complete(a.id)
  const mine = await ok('GET',path,'retailer')
  assert.equal(mine.can_review,true)
  assert.equal(mine.mine,null)
  assert.equal((await api('POST',path,'retailer',{ rating:6,comment:'Di luar rentang' })).status,422)

  await ok('POST',path,'retailer',{ rating:4,comment:'Sesuai pesanan.' })
  await ok('POST',path,'retailer',{ rating:5,comment:'Diperbarui.' })
  const list = await ok('GET',path,'retailer')
  assert.equal(list.summary.total,1)
  assert.equal(list.summary.average,5)
  assert.equal(list.summary.distribution['5'],1)
  assert.equal(list.items[0].comment,'Diperbarui.')
  assert.equal(list.mine.rating,5)
  assert.equal((await api('POST',path,'other',{ rating:3,comment:'Tidak berhak' })).status,403)
  assert.equal((await api('GET','/products/'+randomUUID()+'/reviews')).status,404)
})
test('komplain pengecer tersimpan dan hanya admin dapat menindaklanjuti',async () => {
  const body = { product_id:product,subject:'Tabung penyok',message:'Tabung yang saya terima penyok di bagian bawah.' }
  const created = await ok('POST','/complaints','retailer',body)
  assert.equal(created.status,'BARU')
  assert.equal((await api('POST','/complaints','staff',body)).status,403)
  assert.equal((await api('POST','/complaints','retailer',{ ...body,message:'pendek' })).status,422)
  assert.equal((await api('GET','/complaints','retailer')).status,403)

  assert.equal((await ok('GET','/complaints/my','retailer')).items.length,1)
  assert.equal((await ok('GET','/complaints/my','other')).items.length,0)
  const adminList = await ok('GET','/complaints?status=BARU','admin')
  assert.equal(adminList.items.length,1)
  assert.equal(adminList.items[0].user_name,'retailer')

  assert.equal((await api('PATCH','/complaints/'+created.id,'staff',{ status:'DIPROSES' })).status,403)
  const updated = await ok('PATCH','/complaints/'+created.id,'admin',{ status:'DIPROSES',note:'Dihubungi pengecer.' })
  assert.equal(updated.status,'DIPROSES')
  assert.equal(updated.admin_note,'Dihubungi pengecer.')
  const retailerList = await ok('GET','/complaints/my','retailer')
  assert.equal(retailerList.items[0].status,'DIPROSES')
  assert.equal(retailerList.items[0].admin_note,'Dihubungi pengecer.')
  assert.equal((await ok('GET','/complaints/my','other')).items.length,0)
  const done = await ok('PATCH','/complaints/'+created.id,'admin',{ status:'SELESAI' })
  assert.equal(done.admin_note,'Dihubungi pengecer.')
  assert.equal((await ok('GET','/complaints?status=BARU','admin')).items.length,0)
  assert.equal((await ok('GET','/complaints?q=penyok','admin')).items.length,1)
  assert.equal((await ok('GET','/complaints?limit=1','staff')).items.length,1)
})
test('PostgreSQL multi-koneksi: dua konfirmasi bersaing tidak overselling', { skip:!process.env.TEST_DATABASE_URL },async () => {
  const a = await order(8), b = await order(8)
  const responses = await Promise.all([api('POST',`/orders/${a.id}/confirm`,'staff',{}),api('POST',`/orders/${b.id}/confirm`,'admin',{})])
  assert.deepEqual(responses.map(r => r.status).sort(),[200,409])
  assert.equal((await stock()).reserved_qty,8)
})
test('PostgreSQL multi-koneksi: retry paralel sale/payment dan pembayaran berlebih', { skip:!process.env.TEST_DATABASE_URL },async () => {
  const a = await order(); await confirm(a.id)
  const key = randomUUID(), path = `/orders/${a.id}/complete`
  const body = { payment_type:'BON',amount_paid:0,returns:[{ product_id:product,empty_returned:0 }] }
  const completed = await Promise.all([api('POST',path,'staff',body,key),api('POST',path,'staff',body,key)])
  assert.ok(completed.every(r => r.status===200))
  assert.equal(completed[0]!.body.data.id,completed[1]!.body.data.id)
  const saleId = completed[0]!.body.data.id, payKey = randomUUID(), payPath = `/sales/${saleId}/payments`
  const paid = await Promise.all([api('POST',payPath,'staff',{ amount:50000 },payKey),api('POST',payPath,'staff',{ amount:50000 },payKey)])
  assert.equal(paid[0]!.body.data.payment.id,paid[1]!.body.data.payment.id)
  const over = await Promise.all([api('POST',payPath,'staff',{ amount:100000 }),api('POST',payPath,'admin',{ amount:100000 })])
  assert.deepEqual(over.map(r => r.status).sort(),[200,422])
  assert.equal((await ok('GET','/sales/'+saleId,'admin')).balance,50000)
})
test('pemesanan DELIVERY/PICKUP menyimpan alamat, catatan, rencana bayar, dan filter',async () => {
  assert.equal((await ok('GET','/auth/me','retailer')).address,null)
  const address = 'Jl. Merdeka No. 10, Warung Sumber'
  const delivery = await ok('POST','/orders','retailer',{
    items:[{ product_id:product,quantity:2 }],
    delivery_method:'DELIVERY',delivery_address:address,delivery_note:'Antar sebelum pukul 09.00',
    preferred_payment_method:'TRANSFER',save_address:true,
  })
  assert.equal(delivery.delivery_method,'DELIVERY')
  assert.equal(delivery.delivery_address,address)
  assert.equal(delivery.delivery_note,'Antar sebelum pukul 09.00')
  assert.equal(delivery.preferred_payment_method,'TRANSFER')
  assert.equal(delivery.retailer_address,address)
  assert.equal((await ok('GET','/auth/me','retailer')).address,address)
  const row = (await db.query('SELECT delivery_method,delivery_address,delivery_note,preferred_payment_method FROM orders WHERE id=$1',[delivery.id])).rows[0]!
  assert.deepEqual({ ...row },{
    delivery_method:'DELIVERY',delivery_address:address,
    delivery_note:'Antar sebelum pukul 09.00',preferred_payment_method:'TRANSFER',
  })
  assert.equal((await stock()).reserved_qty,0)
  assert.equal((await db.query('SELECT count(*)::int AS n FROM sales')).rows[0]!.n,0)

  const items = [{ product_id:product,quantity:1 }]
  assert.equal((await api('POST','/orders','retailer',{ items,delivery_method:'DELIVERY' })).status,422)
  assert.equal((await api('POST','/orders','retailer',{ items,delivery_method:'DELIVERY',delivery_address:'abc' })).status,422)
  assert.equal((await api('POST','/orders','retailer',{ items,delivery_method:'PICKUP',delivery_address:address })).status,422)

  const pickup = await ok('POST','/orders','retailer',{
    items,delivery_method:'PICKUP',delivery_note:'Diambil sore',preferred_payment_method:'BON',
  })
  assert.equal(pickup.delivery_method,'PICKUP')
  assert.equal(pickup.delivery_address,null)
  assert.equal(pickup.delivery_note,'Diambil sore')
  assert.equal(pickup.preferred_payment_method,'BON')

  // Pengecer lain tanpa alamat tersimpan: alamat otomatis diisi tanpa save_address.
  const otherDelivery = await ok('POST','/orders','other',{
    items,delivery_method:'DELIVERY',delivery_address:'Jl. Kenanga 12',preferred_payment_method:'TUNAI',
  })
  assert.equal(otherDelivery.delivery_address,'Jl. Kenanga 12')
  assert.equal((await ok('GET','/auth/me','other')).address,'Jl. Kenanga 12')

  assert.equal((await ok('GET','/orders?delivery_method=DELIVERY','admin')).items.length,2)
  assert.equal((await ok('GET','/orders?delivery_method=PICKUP','admin')).items.length,1)
  assert.equal((await ok('GET','/orders/my?delivery_method=PICKUP','retailer')).items.length,1)
  assert.equal((await ok('GET','/orders/my?delivery_method=DELIVERY','retailer')).items.length,1)

  const created = await ok('POST','/retailers','admin',{
    username:'warung_alamat',password:'password-baru-123',name:'Warung Alamat',contact:'081222334477',address:'Jl. Anggrek 7',
  })
  assert.equal(created.address,'Jl. Anggrek 7')
})
test('pengayaan transaksi/piutang/pembayaran dan lookup pengecer operasional',async () => {
  const a = await ok('POST','/orders','retailer',{
    items:[{ product_id:product,quantity:2 }],
    delivery_method:'DELIVERY',delivery_address:'Jl. Melati 5',preferred_payment_method:'BON',
  })
  await confirm(a.id)
  const sale = await complete(a.id,50000,0)

  const detail = await ok('GET','/sales/'+sale.id,'staff')
  assert.equal(detail.retailer_name,'retailer')
  assert.equal(detail.order_number,a.number)
  assert.equal(detail.delivery_method,'DELIVERY')

  const list = await ok('GET','/sales','admin')
  const listed = list.items.find((x: any) => x.id === sale.id)
  assert.equal(listed.retailer_name,'retailer')
  assert.equal(listed.order_number,a.number)
  assert.equal(listed.delivery_method,'DELIVERY')

  const staffList = await ok('GET','/sales','staff')
  const staffRow = staffList.items.find((x: any) => x.id === sale.id)
  assert.equal(staffRow.retailer_name,'retailer')
  assert.equal(staffRow.order_number,a.number)
  assert.equal(staffRow.delivery_method,'DELIVERY')
  assert.ok(!('paid' in staffRow) && !('balance' in staffRow) && !('payment_status' in staffRow))

  const retailerOrders = await ok('GET','/orders/my','retailer')
  const orderRow = retailerOrders.items.find((x: any) => x.id === a.id)
  assert.equal(orderRow.sale.payment_status,'DIBAYAR_SEBAGIAN')
  assert.equal(orderRow.sale.balance,50000)

  const receivables = await ok('GET','/receivables?retailer_id='+retailer,'staff')
  assert.equal(receivables.items[0].retailer_name,'retailer')
  assert.equal(receivables.items[0].order_number,a.number)
  assert.equal(receivables.items[0].delivery_method,'DELIVERY')

  const payments = await ok('GET','/payments?retailer_id='+retailer,'admin')
  assert.equal(payments.items[0].retailer_name,'retailer')
  assert.equal(payments.items[0].actor_name,'staff')
  assert.equal(payments.items[0].sale_number,sale.number)

  const options = await ok('GET','/retailers/options','staff')
  assert.equal(options.items.length,2)
  const option = options.items.find((x: any) => x.id === retailer)
  assert.deepEqual(option,{ id:retailer,name:'retailer',business_name:null,contact:'0812345678' })
  assert.equal((await api('GET','/retailers/options','retailer')).status,403)
  assert.equal((await ok('GET','/retailers/options?q=other','admin')).items.length,1)
})

test('keranjang tersimpan di database, terisolasi per pengecer, validasi stok, dan terhapus saat order diajukan', async () => {
  const p2 = (await ok('POST', '/products', 'admin', { name: 'Regulator', size_kg: null, price: 50000, minimum_stock: 1, active: true })).id
  await ok('POST', '/stock-receipts', 'admin', { items: [{ product_id: p2, full_received: 3, empty_sent: 0 }], reason: 'Pasok regulator' })

  // Karyawan tidak memakai endpoint cart pengecer
  assert.equal((await api('GET', '/cart', 'staff')).status, 403)

  const prodRow = (await ok('GET', '/products?product_id=' + product, 'retailer')).items[0]
  const avail = Number(prodRow.available_qty)

  // Tambah item ke cart
  const afterAdd = await ok('POST', '/cart/items', 'retailer', { product_id: product, quantity: 2 })
  assert.equal(afterAdd.items.length, 1)
  assert.equal(afterAdd.items[0].quantity, 2)

  // Tambah item yang sama -> kuantitas bertambah; melebihi stok ditolak
  const afterAddMore = await ok('POST', '/cart/items', 'retailer', { product_id: product, quantity: 3 })
  assert.equal(afterAddMore.items[0].quantity, 5)
  assert.equal((await api('POST', '/cart/items', 'retailer', { product_id: product, quantity: avail - 4 })).status, 409)

  // Isolasi antar pengecer
  assert.equal((await ok('GET', '/cart', 'other')).items.length, 0)

  // Update kuantitas & tambah produk kedua
  await ok('POST', '/cart/items', 'retailer', { product_id: p2, quantity: 2 })
  const afterPatch = await ok('PATCH', '/cart/items/' + product, 'retailer', { quantity: 3 })
  assert.equal(afterPatch.items.find((i: any) => i.product_id === product).quantity, 3)

  // Submit order hanya untuk product -> product terhapus dari cart_items, p2 tetap ada
  await ok('POST', '/orders', 'retailer', { items: [{ product_id: product, quantity: 3 }], delivery_method: 'PICKUP', preferred_payment_method: 'TUNAI' })
  const afterOrder = await ok('GET', '/cart', 'retailer')
  assert.equal(afterOrder.items.length, 1)
  assert.equal(afterOrder.items[0].product_id, p2)

  // Hapus satu item & kosongkan cart
  await ok('POST', '/cart/items', 'retailer', { product_id: product, quantity: 1 })
  const afterDeleteOne = await ok('DELETE', '/cart/items/' + p2, 'retailer')
  assert.equal(afterDeleteOne.items.length, 1)
  assert.equal(afterDeleteOne.items[0].product_id, product)

  await ok('DELETE', '/cart', 'retailer')
  assert.equal((await ok('GET', '/cart', 'retailer')).items.length, 0)
})
