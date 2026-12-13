import assert from 'node:assert/strict'

async function runHomepageE2ETests() {
  const BASE_URL = 'http://localhost:3000'
  console.log(`\n🔍 Memulai End-to-End Verification untuk Homepage: ${BASE_URL}\n`)

  // 1. Uji HTTP GET Homepage
  console.log('1. Menguji HTTP GET pada "/"...')
  const res = await fetch(`${BASE_URL}/`, {
    headers: { 'Accept': 'text/html' }
  })
  assert.equal(res.status, 200, 'Homepage harus mengembalikan status HTTP 200')
  const html = await res.text()
  console.log('   ✅ HTTP 200 OK diterima dari server.')

  // 2. Verifikasi Title & Font Head
  console.log('2. Memverifikasi Title & Font Plus Jakarta Sans di Head...')
  assert.ok(html.includes('Portal Mitra &amp; Operasional Pangkalan LPG Kebakalan') || html.includes('Portal Mitra & Operasional Pangkalan LPG Kebakalan'), 'Title halaman harus sesuai')
  assert.ok(html.includes('fonts.googleapis.com'), 'Head harus memuat preconnect / link Google Fonts')
  assert.ok(html.includes('Plus+Jakarta+Sans'), 'Head harus memuat stylesheet Plus Jakarta Sans')
  console.log('   ✅ Head metadata & Google Fonts valid.')

  // 3. Verifikasi Sticky Header & Navigasi
  console.log('3. Memverifikasi Sticky Header & Identitas Brand...')
  assert.ok(html.includes('Pangkalan LPG') && html.includes('Kebakalan'), 'Brand title harus memuat Pangkalan LPG Kebakalan')
  assert.ok(html.includes('Agen Resmi Pertamina') && html.includes('Mitra B2B'), 'Brand subtitle harus memuat info Agen Resmi Pertamina')
  assert.ok(html.includes('#katalog'), 'Navigasi harus memiliki anchor #katalog')
  assert.ok(html.includes('#alur'), 'Navigasi harus memiliki anchor #alur')
  assert.ok(html.includes('#operasional'), 'Navigasi harus memiliki anchor #operasional')
  assert.ok(html.includes('btn-login-main') || html.includes('Masuk'), 'Tombol Masuk harus tersedia di header')
  console.log('   ✅ Header & brand navigation terverifikasi.')

  // 4. Verifikasi Hero Section
  console.log('4. Memverifikasi Hero Section...')
  assert.ok(html.includes('Sistem Pemesanan Mitra Pengecer Resmi'), 'Badge hero harus tampil')
  assert.ok(html.includes('Pasokan Stok LPG'), 'Judul hero harus memuat "Pasokan Stok LPG"')
  assert.ok(html.includes('Lebih Pasti &amp; Terjadwal') || html.includes('Lebih Pasti & Terjadwal'), 'Judul gradasi harus sesuai')
  assert.ok(html.includes('Masuk Portal Pengecer') || html.includes('Buka Dashboard Portal'), 'Tombol CTA utama harus ada')
  assert.ok(html.includes('Hubungi Pangkalan'), 'Tombol WhatsApp harus ada')
  assert.ok(html.includes('https://wa.me/6285713812951'), 'Tautan WhatsApp harus mengarah ke nomor pemilik yang benar')
  assert.ok(html.includes('Rabu &amp; Sabtu') || html.includes('Rabu & Sabtu'), 'Metrik pasokan agen harus ada')
  assert.ok(html.includes('3 Varian'), 'Metrik 3 varian harus ada')
  assert.ok(html.includes('Catatan Bon Digital'), 'Metrik bon digital harus ada')
  assert.ok(html.includes('Operasional Distribusi Tabung Gas LPG Pangkalan'), 'Foto hero harus memiliki alt text operasional')
  assert.ok(html.includes('Mitra UMKM Resmi'), 'Overlay foto harus memuat badge Mitra UMKM Resmi')
  console.log('   ✅ Hero section lengkap dengan copywriting tajam & visual.')

  // 5. Verifikasi Katalog Tabung (#katalog)
  console.log('5. Memverifikasi Katalog Tabung (#katalog)...')
  assert.ok(html.includes('Katalog Pangkalan'), 'Subtag katalog harus ada')
  assert.ok(html.includes('Varian Tabung Tersedia'), 'Heading varian harus ada')
  const catalogResponse = await fetch(`${BASE_URL}/api/products?limit=100`)
  assert.ok(catalogResponse.ok, 'Endpoint katalog produk harus merespons sukses')
  const catalogPayload = await catalogResponse.json() as { data?: { items?: Array<{ name: string; active: boolean; size_kg: number | null }> } }
  const catalogItems = catalogPayload.data?.items?.filter(product => product.active && product.size_kg !== null) ?? []
  assert.ok(catalogItems.length >= 3, 'Katalog tabung aktif harus memuat minimal 3 produk')
  assert.ok(catalogItems.some(product => product.name.includes('LPG 3 kg')), 'Produk LPG 3 kg harus tersedia')
  assert.ok(catalogItems.some(product => product.name.includes('Bright Gas')), 'Produk Bright Gas harus tersedia')
  console.log(`   ✅ ${catalogItems.length} produk tabung aktif terverifikasi melalui API.`)

  // 6. Verifikasi Alur Pemesanan (#alur)
  console.log('6. Memverifikasi Alur Pemesanan (#alur)...')
  assert.ok(html.includes('Empat Langkah Pesan dari Ponsel'), 'Judul alur harus ada')
  assert.ok(html.includes('Langkah 01') && html.includes('Masuk Akun'), 'Langkah 1 harus ada')
  assert.ok(html.includes('Langkah 02') && html.includes('Ajukan Pesanan'), 'Langkah 2 harus ada')
  assert.ok(html.includes('Langkah 03') && html.includes('Stok Disisihkan'), 'Langkah 3 harus ada')
  assert.ok(html.includes('Langkah 04') && html.includes('Serah-Terima'), 'Langkah 4 harus ada')
  console.log('   ✅ 4 langkah pemesanan Bento Box terverifikasi.')

  // 7. Verifikasi Operasional & Batas Layanan (#operasional)
  console.log('7. Memverifikasi Operasional & Batas Layanan (#operasional)...')
  assert.ok(html.includes('Operasional Pangkalan'), 'Judul operasional pangkalan harus ada')
  assert.ok(html.includes('07.00 – 17.00 WIB'), 'Jam buka pangkalan harus ada')
  assert.ok(html.includes('Desa Kebakalan') || html.includes('Desa%20Kebakalan'), 'Alamat pangkalan harus tercantum')
  assert.ok(html.includes('Ketentuan Resmi Subsidi'), 'Badge ketentuan subsidi harus ada')
  assert.ok(html.includes('Batas Layanan LPG 3 kg'), 'Judul batas layanan harus ada')
  assert.ok(html.includes('tidak mengumpulkan atau menyimpan data NIK/KTP'), 'Aturan tidak mengumpulkan NIK/KTP harus ada')
  assert.ok(html.includes('MAP Pertamina'), 'Aturan integrasi MAP Pertamina di luar sistem harus ada')
  console.log('   ✅ Ketentuan operasional & batasan PRD terverifikasi.')

  // 8. Verifikasi Footer & Akses Cepat
  console.log('8. Memverifikasi Footer & Akses Cepat...')
  assert.ok(html.includes('Pangkalan LPG Kebakalan'), 'Nama pangkalan di footer harus ada')
  assert.ok(html.includes('0857-1381-2951'), 'Nomor layanan pengecer di footer harus ada')
  assert.ok(html.includes('Akses Uji Coba Role &amp; Halaman Sistem') || html.includes('Akses Uji Coba Role & Halaman Sistem'), 'Bar akses cepat pengujian harus ada')
  assert.ok(html.includes('/login'), 'Tautan ke /login harus ada')
  assert.ok(html.includes('/register'), 'Tautan ke /register harus ada')
  console.log('   ✅ Footer & navigasi pengembang terverifikasi.')

  // 9. Verifikasi Modal Login Script & Attributes
  console.log('9. Memverifikasi struktur Modal Login...')
  assert.ok(html.includes('Masuk Portal') || html.includes('loginForm'), 'Komponen modal login terdaftar')
  assert.ok(html.includes('Username atau Email') || html.includes('login-identity'), 'Input username atau email ada')
  assert.ok(html.includes('Kata Sandi') || html.includes('login-pass'), 'Input kata sandi ada')
  console.log('   ✅ Komponen dialog Login Modal terintegrasi dengan benar.')

  console.log('\n🎉 SELURUH PENGUJIAN END-TO-END HOMEPAGE BERHASIL 100%! TIDAK ADA BUG/ERROR.\n')
}

// Jalankan server jika belum berjalan
import { spawn } from 'node:child_process'

async function ensureServerRunning() {
  try {
    const check = await fetch('http://localhost:3000/')
    if (check.ok) return null
  } catch {
    // Belum berjalan, start
  }
  const proc = spawn('node', ['.output/server/index.mjs'], { stdio: 'ignore' })
  await new Promise(r => setTimeout(r, 2000))
  return proc
}

ensureServerRunning().then(async proc => {
  try {
    await runHomepageE2ETests()
  } finally {
    if (proc) proc.kill()
  }
}).catch(err => {
  console.error('❌ E2E Test Gagal:', err)
  process.exit(1)
})
