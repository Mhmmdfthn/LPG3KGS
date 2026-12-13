import { z } from 'zod'

export const uuid = z.uuid()
export const qty = z.number().int().min(0).max(1_000_000)
export const rupiah = z.number().int().min(0).max(2147483647)
export const reason = z.string().trim().min(3).max(500)
export const password = z.string().min(10).max(72).refine(s => Buffer.byteLength(s, 'utf8') <= 72, 'Kata sandi maksimal 72 byte.')
export const username = z.string().trim().toLowerCase().regex(/^[a-z0-9_.-]{3,50}$/)
export const account = z.object({
  username, password,
  name: z.string().trim().min(2).max(120),
  business_name: z.string().trim().min(2).max(120).optional(),
  contact: z.string().trim().regex(/^\+?[0-9 ()-]{6,30}$/),
  email: z.email().max(254).toLowerCase().optional(),
  address: z.string().trim().min(5).max(500).optional(),
}).strict()
export const registration = account.extend({ password_confirmation: password }).refine(v => v.password === v.password_confirmation, 'Konfirmasi kata sandi tidak sama.')
export const accountPatch = account.omit({ password: true }).partial().extend({ status: z.enum(['ACTIVE','INACTIVE']).optional() }).strict().refine(v => Object.keys(v).length > 0)
export const profile = z.object({
  name: z.string().trim().min(2).max(120).optional(),
  business_name: z.string().trim().min(2).max(120).optional(),
  contact: z.string().trim().regex(/^\+?[0-9 ()-]{6,30}$/).optional(),
  email: z.email().max(254).toLowerCase().optional(),
  address: z.string().trim().min(5).max(500).optional(),
}).strict().refine(v => Object.keys(v).length > 0)
// size_kg null = aksesoris (kompor, regulator); tabung tetap wajib > 0.
const productImage = z.string().regex(/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/, 'Format gambar tidak valid.').max(2_800_000).optional().nullable()
const productFields = z.object({ name: z.string().trim().min(2).max(120), size_kg: z.number().positive().max(100).multipleOf(0.01).nullable().optional(), price: rupiah, minimum_stock: qty, active: z.boolean(), image_url: productImage }).strict()
export const product = productFields.extend({ minimum_stock: qty.default(0), active: z.boolean().default(true) })
export const productPatch = productFields.partial().strict().refine(v => Object.keys(v).length > 0)
export const orderItem = z.object({ product_id: uuid, quantity: qty.refine(v => v > 0) }).strict()
export const cartAddItem = z.object({ product_id: uuid, quantity: qty.refine(v => v > 0) }).strict()
export const cartSetQty = z.object({ quantity: qty }).strict()
export const uniqueItems = <T extends { product_id: string }>(items: T[]) => new Set(items.map(i => i.product_id)).size === items.length
export const orderBody = z.object({
  items: z.array(orderItem).min(1).max(50).refine(uniqueItems, 'Produk tidak boleh berulang.'),
  delivery_method: z.enum(['DELIVERY', 'PICKUP']).default('PICKUP'),
  delivery_address: z.string().trim().min(5).max(500).optional(),
  delivery_note: z.string().trim().max(500).optional(),
  preferred_payment_method: z.enum(['TUNAI', 'TRANSFER', 'BON']).default('TUNAI'),
  save_address: z.boolean().optional(),
}).strict().superRefine((val, ctx) => {
  if (val.delivery_method === 'DELIVERY' && (!val.delivery_address || val.delivery_address.trim().length < 5)) {
    ctx.addIssue({
      code: 'custom',
      path: ['delivery_address'],
      message: 'Alamat pengantaran wajib diisi minimal 5 karakter untuk opsi dikirim pangkalan.',
    })
  }
  if (val.delivery_method === 'PICKUP' && val.delivery_address) {
    ctx.addIssue({
      code: 'custom',
      path: ['delivery_address'],
      message: 'Alamat pengantaran tidak diperlukan untuk pengambilan langsung di pangkalan.',
    })
  }
})
export const settlement = z.object({
  payment_type: z.enum(['TUNAI','BON']), amount_paid: rupiah,
  method: z.enum(['TUNAI','TRANSFER','LAINNYA']).default('TUNAI'),
  note: z.string().trim().max(500).optional(),
  returns: z.array(z.object({ product_id: uuid, empty_returned: qty }).strict()).min(1).max(50).refine(uniqueItems),
}).strict()
export const directBody = z.object({
  items: z.array(orderItem.extend({ empty_returned: qty })).min(1).max(50).refine(uniqueItems),
  amount_paid: rupiah,
  method: z.enum(['TUNAI','TRANSFER','LAINNYA']).default('TUNAI'),
  note: z.string().trim().max(500).optional(),
}).strict()
export const payment = z.object({ amount: rupiah.refine(v => v > 0), method: z.enum(['TUNAI','TRANSFER','LAINNYA']).default('TUNAI'), note: z.string().trim().max(500).optional(), paid_at: z.iso.datetime({ offset: true }).refine(v => Date.parse(v) <= Date.now(), 'Tanggal pembayaran tidak boleh di masa depan.').optional() }).strict()
export const receipt = z.object({ items: z.array(z.object({ product_id: uuid, full_received: qty, empty_sent: qty }).strict().refine(v => v.full_received + v.empty_sent > 0)).min(1).max(50).refine(uniqueItems), reason }).strict()
export const adjustment = z.object({ product_id: uuid, full_delta: z.number().int().min(-1_000_000).max(1_000_000), empty_delta: z.number().int().min(-1_000_000).max(1_000_000), reason }).strict().refine(v => v.full_delta !== 0 || v.empty_delta !== 0)
export const reviewBody = z.object({ rating: z.number().int().min(1).max(5), comment: z.string().trim().max(1000).default('') }).strict()
export const complaintBody = z.object({
  product_id: uuid.optional(),
  subject: z.string().trim().min(3).max(160),
  message: z.string().trim().min(10).max(2000),
}).strict()
export const complaintStatus = z.object({
  status: z.enum(['BARU','DIPROSES','SELESAI']),
  note: z.string().trim().max(1000).optional(),
}).strict()
const date = z.iso.date()
export const filters = z.object({
  page: z.coerce.number().int().min(1).max(1_000_000).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(25),
  from: date.optional(), to: date.optional(),
  retailer_id: uuid.optional(), product_id: uuid.optional(), actor_id: uuid.optional(),
  status: z.string().max(40).optional(), q: z.string().trim().max(100).optional(),
  type: z.enum(['RECEIPT','ADJUSTMENT','RESERVE','RELEASE','SALE']).optional(),
  source: z.enum(['ORDER','DIRECT']).optional(), payment_type: z.enum(['TUNAI','BON']).optional(),
  payment_status: z.enum(['LUNAS','BELUM_DIBAYAR','DIBAYAR_SEBAGIAN']).optional(),
  delivery_method: z.enum(['DELIVERY','PICKUP']).optional(),
  action: z.string().max(80).optional(),
}).strict().refine(v => !v.from || !v.to || v.from <= v.to, 'Rentang tanggal tidak valid.')
export type Filters = z.infer<typeof filters>
