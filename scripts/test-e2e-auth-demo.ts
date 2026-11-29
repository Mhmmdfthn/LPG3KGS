import assert from 'node:assert/strict'

async function runAuthDemoTests() {
  const BASE_URL = 'http://localhost:3000'
  console.log(`\n🔍 Memulai Pengujian Fitur Akun Demo & Sinkronisasi Autentikasi: ${BASE_URL}\n`)

  // 1. Verifikasi Halaman Login (/login) memiliki komponen AKUN DEMO
  console.log('1. Memeriksa Halaman Login (/login)...')
  const loginRes = await fetch(`${BASE_URL}/login`)
  assert.equal(loginRes.status, 200, 'Halaman login harus 200 OK')
  const loginHtml = await loginRes.text()
  assert.ok(loginHtml.includes('demo-login-box') || loginHtml.includes('Akun demo'), 'Kotak AKUN DEMO harus ada di /login')
  assert.ok(loginHtml.includes('Admin') && loginHtml.includes('Karyawan') && loginHtml.includes('Pengecer'), 'Tombol Admin, Karyawan, dan Pengecer harus ada di /login')
  console.log('   ✅ Halaman /login memuat kotak AKUN DEMO (Admin, Karyawan, Pengecer).')

  // 2. Verifikasi Halaman Registrasi (/register) memiliki komponen AKUN DEMO & Quick Fill
  console.log('2. Memeriksa Halaman Registrasi (/register)...')
  const regRes = await fetch(`${BASE_URL}/register`)
  assert.equal(regRes.status, 200, 'Halaman register harus 200 OK')
  const regHtml = await regRes.text()
  assert.ok(regHtml.includes('demo-login-box') || regHtml.includes('Akun demo'), 'Kotak AKUN DEMO harus ada di /register')
  assert.ok(regHtml.includes('quick-fill-box') || regHtml.includes('PILIHAN PENGUJIAN OTOMATIS'), 'Kotak Pengujian Otomatis harus ada di /register')
  console.log('   ✅ Halaman /register memuat kotak AKUN DEMO dan Pengujian Otomatis.')

  // 3. Verifikasi Homepage (/) memiliki sinkronisasi autentikasi dan modal akun demo
  console.log('3. Memeriksa Homepage (/) untuk Modal Login & Demo Roles...')
  const homeRes = await fetch(`${BASE_URL}/`)
  assert.equal(homeRes.status, 200, 'Homepage harus 200 OK')
  const homeHtml = await homeRes.text()
  assert.ok(homeHtml.includes('AKUN DEMO'), 'Modal homepage harus memuat label AKUN DEMO')
  assert.ok(homeHtml.includes('btn-demo-chip'), 'Tombol role demo chip harus ada di modal homepage')
  assert.ok(homeHtml.includes('btn-login-main'), 'Tombol Masuk harus ada di sticky header')
  console.log('   ✅ Homepage memuat sinkronisasi autentikasi dan tombol AKUN DEMO di modal.')

  console.log('\n🎉 SELURUH PENGUJIAN AKUN DEMO & AUTENTIKASI BERHASIL 100%!\n')
}

runAuthDemoTests().catch(err => {
  console.error('❌ Test Gagal:', err)
  process.exit(1)
})
