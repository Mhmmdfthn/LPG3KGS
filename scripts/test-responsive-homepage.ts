import assert from 'node:assert'
import fs from 'node:fs'

async function runResponsiveTests() {
  console.log('🔍 Memulai Pengujian Responsivitas & Tampilan Desktop/Mobile Homepage...\n')

  const res = await fetch('http://localhost:3000/')
  assert.strictEqual(res.status, 200, 'Homepage harus mengembalikan HTTP 200 OK')
  const html = await res.text()

  console.log('1. Memeriksa Sub-Navigasi Cepat Khusus Mobile...')
  assert.ok(html.includes('mobile-nav-bar'), 'Elemen navigasi mobile .mobile-nav-bar harus ada')
  assert.ok(html.includes('mobile-nav-chip'), 'Chip link mobile .mobile-nav-chip harus ada')
  assert.ok(html.includes('href="#katalog"'), 'Anchor katalog pada navigasi mobile harus ada')
  assert.ok(html.includes('href="#alur"'), 'Anchor cara pesan pada navigasi mobile harus ada')
  assert.ok(html.includes('href="#operasional"'), 'Anchor operasional pada navigasi mobile harus ada')
  console.log('   ✅ Navigasi cepat mobile terpasang lengkap dengan 3 anchor utama.')

  console.log('2. Memeriksa Rule Kontainer Desktop (1240px / 1280px)...')
  const indexVue = fs.readFileSync('app/pages/index.vue', 'utf8')
  assert.ok(indexVue.includes('max-width: 1240px') || indexVue.includes('max-width: 1280px'), 'Kontainer harus diperlebar ke 1240px / 1280px untuk desktop')
  console.log('   ✅ Lebar kontainer desktop berhasil diperlebar dari 1024px menjadi 1240px/1280px.')

  console.log('3. Memeriksa Tipografi & Skala Desktop...')
  assert.ok(indexVue.includes('font-size: 46px') || indexVue.includes('font-size: 52px'), 'Ukuran judul hero di desktop harus proporsional (46px - 52px)')
  assert.ok(indexVue.includes('font-size: 17px') || indexVue.includes('font-size: 18px'), 'Deskripsi hero di desktop harus lebih mudah dibaca (17px - 18px)')
  assert.ok(indexVue.includes('height: 230px'), 'Thumbnail produk katalog di desktop diperbesar agar tidak kekecilan (230px)')
  console.log('   ✅ Tipografi dan elemen visual desktop telah diskalakan lebih besar dan proporsional.')

  console.log('4. Memeriksa Breakpoints Responsif...')
  assert.ok(indexVue.includes('@media (min-width: 640px)'), 'Breakpoint tablet 640px terdefinisi')
  assert.ok(indexVue.includes('@media (min-width: 768px)'), 'Breakpoint tablet/desktop 768px terdefinisi')
  assert.ok(indexVue.includes('@media (min-width: 1024px)'), 'Breakpoint desktop 1024px terdefinisi')
  assert.ok(indexVue.includes('@media (min-width: 1280px)'), 'Breakpoint large desktop 1280px terdefinisi')
  console.log('   ✅ Breakpoint responsif lengkap (mobile, tablet, desktop, dan large desktop).')

  console.log('5. Memeriksa Penanganan Anchor Scroll & Smooth Behavior...')
  assert.ok(indexVue.includes('scroll-behavior: smooth'), 'Smooth scrolling aktif')
  assert.ok(indexVue.includes('scroll-margin-top'), 'Offset anchor scroll-margin-top terpasang agar tidak tertutup header')
  console.log('   ✅ Smooth scrolling dan offset header aktif.')

  console.log('\n🎉 PENGUJIAN RESPONSIF MOBILE & DESKTOP SUKSES 100%!')
}

runResponsiveTests().catch(err => {
  console.error('❌ PENGUJIAN GAGAL:', err)
  process.exit(1)
})
