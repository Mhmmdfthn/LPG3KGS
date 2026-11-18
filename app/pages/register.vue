<script setup lang="ts">
import type { UserRole } from '~/types/models'

definePageMeta({
  layout: false
})

const { register, demoLogin } = useAuth()
const { api } = useApi()
const { showSuccess, showError } = useNotification()

const demoRoles = ref<UserRole[]>(['admin', 'karyawan', 'pengecer'])
const activeDemoRole = ref('')
const isDemoLoading = ref(false)

const roleLabels: Record<UserRole, string> = {
  admin: 'Admin',
  karyawan: 'Karyawan',
  pengecer: 'Pengecer',
}

onMounted(async () => {
  try {
    const res = await api<{ roles: UserRole[] }>('/auth/demo-roles')
    if (res.roles && res.roles.length > 0) {
      demoRoles.value = res.roles
    }
  } catch {
    // Tetap sediakan 3 role standar
  }
})

async function handleDemoLogin(role: UserRole) {
  if (isDemoLoading.value) return
  isDemoLoading.value = true
  activeDemoRole.value = role
  try {
    const loggedUser = await demoLogin(role)
    showSuccess(`Selamat datang kembali, ${loggedUser.name}!`, 'Masuk Berhasil')
    if (loggedUser.role === 'admin') navigateTo('/admin')
    else if (loggedUser.role === 'karyawan') navigateTo('/staff')
    else navigateTo('/retailer')
  } catch (err: any) {
    showError(err.message || 'Gagal masuk demo.', 'Gagal Masuk')
  } finally {
    isDemoLoading.value = false
    activeDemoRole.value = ''
  }
}

const form = reactive({
  name: '',
  business_name: '',
  contact: '',
  email: '',
  username: '',
  password: '',
  password_confirmation: ''
})

const errors = reactive<Record<string, string>>({})
const isSubmitting = ref(false)
const globalError = ref('')

function validate(): boolean {
  Object.keys(errors).forEach(k => delete errors[k])
  globalError.value = ''
  let valid = true

  if (!form.name || form.name.trim().length < 2) {
    errors.name = 'Nama penanggung jawab minimal 2 karakter.'
    valid = false
  }

  if (form.business_name && form.business_name.trim().length < 2) {
    errors.business_name = 'Nama usaha minimal 2 karakter jika diisi.'
    valid = false
  }

  if (!form.contact || !/^\+?[0-9 ()-]{6,30}$/.test(form.contact.trim())) {
    errors.contact = 'Nomor kontak telepon/WhatsApp tidak valid (minimal 6 angka).'
    valid = false
  }

  if (form.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
    errors.email = 'Format alamat email tidak valid.'
    valid = false
  }

  if (!form.username || !/^[a-z0-9_.-]{3,50}$/.test(form.username.trim())) {
    errors.username = 'Username wajib huruf kecil/angka (3–50 karakter: a-z, 0-9, _, ., -).'
    valid = false
  }

  if (!form.password || form.password.length < 10) {
    errors.password = 'Kata sandi minimal 10 karakter.'
    valid = false
  }

  if (form.password !== form.password_confirmation) {
    errors.password_confirmation = 'Konfirmasi kata sandi tidak cocok.'
    valid = false
  }

  return valid
}

async function handleRegister() {
  if (!validate()) {
    showError('Periksa kembali kolom isian formulir yang ditandai merah.', 'Form Tidak Lengkap')
    return
  }

  isSubmitting.value = true
  globalError.value = ''

  try {
    await new Promise(resolve => setTimeout(resolve, 600))

    const newUser = await register({
      username: form.username,
      password: form.password,
      name: form.name,
      business_name: form.business_name || undefined,
      contact: form.contact,
      email: form.email || undefined
    })

    showSuccess(`Pendaftaran atas nama ${newUser.name} berhasil diajukan!`, 'Pengajuan Diterima')
    navigateTo('/registration-pending')
  } catch (err: any) {
    globalError.value = err.message || 'Gagal mengajukan pendaftaran.'
    showError(globalError.value, 'Registrasi Gagal')
  } finally {
    isSubmitting.value = false
  }
}

// Shortcut pengujian form registrasi
function autoFill(type: 'valid' | 'duplicate_user' | 'mismatch_pass') {
  globalError.value = ''
  Object.keys(errors).forEach(k => delete errors[k])

  if (type === 'valid') {
    const randomSuffix = Math.floor(Math.random() * 900 + 100)
    form.name = 'Hendra Pratama'
    form.business_name = `Warung Berkah ${randomSuffix}`
    form.contact = '081399887766'
    form.email = `hendra_${randomSuffix}@gmail.com`
    form.username = `warung_berkah_${randomSuffix}`
    form.password = 'sandi-aman-123'
    form.password_confirmation = 'sandi-aman-123'
  } else if (type === 'duplicate_user') {
    form.name = 'Ahmad Fauzi KW'
    form.business_name = 'Toko Tiruan'
    form.contact = '081233445566'
    form.email = 'ahmad.kw@gmail.com'
    form.username = 'warung_sumber' // Username ini sudah ada di mock
    form.password = 'sandi-aman-123'
    form.password_confirmation = 'sandi-aman-123'
  } else if (type === 'mismatch_pass') {
    form.name = 'Joko Susanto'
    form.business_name = 'Kios Jaya'
    form.contact = '085611223344'
    form.username = 'kios_joko_99'
    form.password = 'sandi-pertama-123'
    form.password_confirmation = 'sandi-berbeda-456'
  }
}
</script>

<template>
  <div class="register-page">
    <!-- Header publik, selaras dengan landing page -->
    <header class="reg-header">
      <div class="reg-header-inner">
        <NuxtLink to="/" class="reg-brand" aria-label="Kembali ke beranda Pangkalan LPG Berkah Jaya">
          <span class="reg-brand-logo" aria-hidden="true">
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z"/>
            </svg>
          </span>
          <span class="reg-brand-copy">
            <span class="reg-brand-name">Pangkalan LPG <span class="reg-brand-accent">Berkah Jaya</span></span>
            <span class="reg-brand-sub">Agen Resmi Pertamina &bull; Mitra B2B</span>
          </span>
        </NuxtLink>

        <div class="reg-header-actions">
          <span class="reg-header-question">Sudah punya akun?</span>
          <NuxtLink to="/login" class="reg-header-login">
            <span>Masuk</span>
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="M5 12h14"/><path d="m12 5 7 7-7 7"/>
            </svg>
          </NuxtLink>
        </div>
      </div>
    </header>

    <main class="reg-main">
      <div class="reg-shell">
        <!-- Panel informasi mitra (desktop) -->
        <aside class="reg-aside" aria-label="Informasi pendaftaran mitra pengecer">
          <div class="reg-aside-inner">
            <span class="reg-aside-badge">
              <span class="reg-aside-dot" aria-hidden="true"></span>
              Pendaftaran Mitra Pengecer
            </span>

            <p class="reg-aside-title">Pasokan LPG lebih pasti untuk warung Anda.</p>
            <p class="reg-aside-desc">
              Daftarkan usaha Anda sebagai mitra pengecer resmi Pangkalan LPG Berkah Jaya.
              Pengajuan diverifikasi langsung oleh admin pangkalan.
            </p>

            <ul class="reg-benefits">
              <li class="reg-benefit">
                <span class="reg-benefit-icon" aria-hidden="true">
                  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
                    <polyline points="20 6 9 17 4 12"/>
                  </svg>
                </span>
                <div>
                  <strong>Pesan langsung dari ponsel</strong>
                  <span>Ajukan pesanan tanpa harus datang saat stok sedang kosong.</span>
                </div>
              </li>

              <li class="reg-benefit">
                <span class="reg-benefit-icon" aria-hidden="true">
                  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
                    <polyline points="20 6 9 17 4 12"/>
                  </svg>
                </span>
                <div>
                  <strong>Status &amp; bon transparan</strong>
                  <span>Pantau pesanan, riwayat transaksi, dan sisa bon dalam satu akun.</span>
                </div>
              </li>

              <li class="reg-benefit">
                <span class="reg-benefit-icon" aria-hidden="true">
                  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
                    <polyline points="20 6 9 17 4 12"/>
                  </svg>
                </span>
                <div>
                  <strong>Ketersediaan stok lebih jelas</strong>
                  <span>Lihat stok tabung penuh yang tersedia setelah akun disetujui.</span>
                </div>
              </li>
            </ul>

            <div class="reg-aside-meta">
              <div class="reg-meta-item">
                <span class="reg-meta-val">3 Varian</span>
                <span class="reg-meta-lbl">3 kg, 5,5 kg &amp; 12 kg</span>
              </div>
              <div class="reg-meta-item">
                <span class="reg-meta-val">Rabu &amp; Sabtu</span>
                <span class="reg-meta-lbl">Jadwal pasokan agen</span>
              </div>
            </div>

            <div class="reg-aside-help">
              <span class="reg-help-icon" aria-hidden="true">
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
                </svg>
              </span>
              <p>
                Butuh bantuan pendaftaran?<br>
                <strong>0812-3456-7890</strong> &bull; 07.00–17.00 WIB
              </p>
            </div>
          </div>
        </aside>

        <!-- Kartu formulir pendaftaran -->
        <section class="reg-card" aria-labelledby="register-title">
          <div class="reg-card-head">
            <span class="reg-card-eyebrow">Formulir Pendaftaran</span>
            <h1 id="register-title" class="reg-card-title">Daftar Akun Pengecer B2B</h1>
            <p class="reg-card-subtitle">
              Lengkapi data usaha Anda. Pengajuan akan ditinjau admin pangkalan
              sebelum akun dapat digunakan untuk memesan.
            </p>
          </div>

          <ol class="reg-progress" aria-label="Tahapan pendaftaran">
            <li class="reg-progress-item reg-progress-item-active">
              <span class="reg-progress-num">1</span>
              <span class="reg-progress-label">Data usaha</span>
            </li>
            <li class="reg-progress-item">
              <span class="reg-progress-num">2</span>
              <span class="reg-progress-label">Verifikasi admin</span>
            </li>
            <li class="reg-progress-item">
              <span class="reg-progress-num">3</span>
              <span class="reg-progress-label">Akun aktif</span>
            </li>
          </ol>

          <!-- Alert Error Banner jika pendaftaran gagal/duplikat -->
          <div v-if="globalError" class="reg-alert" role="alert">
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/>
              <line x1="12" x2="12" y1="9" y2="13"/>
              <line x1="12" x2="12.01" y1="17" y2="17"/>
            </svg>
            <div class="reg-alert-body">
              <strong>Pengajuan gagal diproses.</strong>
              <span>{{ globalError }}</span>
            </div>
          </div>

          <form class="reg-form" novalidate @submit.prevent="handleRegister">
            <div class="reg-section">
              <div class="reg-section-head">
                <span class="reg-section-num">1</span>
                <span class="reg-section-label">Data penanggung jawab &amp; usaha</span>
              </div>

              <div class="reg-grid">
                <BaseInput
                  v-model="form.name"
                  label="Nama Penanggung Jawab"
                  placeholder="Nama lengkap..."
                  :error-text="errors.name"
                  required
                />

                <BaseInput
                  v-model="form.business_name"
                  label="Nama Usaha / Warung (Opsional)"
                  placeholder="Contoh: Warung Berkah"
                  helper-text="Nama toko atau warung kelontong"
                  :error-text="errors.business_name"
                />

                <BaseInput
                  v-model="form.contact"
                  label="Nomor Kontak (Telepon / WA)"
                  placeholder="081234567890"
                  :error-text="errors.contact"
                  required
                />

                <BaseInput
                  v-model="form.email"
                  type="email"
                  label="Email (Opsional)"
                  placeholder="nama@email.com"
                  :error-text="errors.email"
                />
              </div>
            </div>

            <div class="reg-section">
              <div class="reg-section-head">
                <span class="reg-section-num">2</span>
                <span class="reg-section-label">Akun akses portal</span>
              </div>

              <div class="reg-grid">
                <div class="reg-span-2">
                  <BaseInput
                    v-model="form.username"
                    label="Username Akun"
                    placeholder="warung_anda (huruf kecil)"
                    helper-text="Digunakan saat masuk ke sistem (3–50 karakter: a-z, 0-9, _, ., -)"
                    :error-text="errors.username"
                    required
                  />
                </div>

                <BaseInput
                  v-model="form.password"
                  type="password"
                  label="Kata Sandi"
                  placeholder="Minimal 10 karakter..."
                  :error-text="errors.password"
                  required
                />

                <BaseInput
                  v-model="form.password_confirmation"
                  type="password"
                  label="Konfirmasi Kata Sandi"
                  placeholder="Ulangi kata sandi..."
                  :error-text="errors.password_confirmation"
                  required
                />
              </div>
            </div>

            <div class="reg-privacy">
              <span class="reg-privacy-icon" aria-hidden="true">
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
                </svg>
              </span>
              <p>
                <strong>Privasi &amp; kepatuhan:</strong> Website pangkalan tidak meminta atau menyimpan
                NIK/KTP. Pendataan resmi konsumen LPG 3 kg bersubsidi tetap dilakukan melalui aplikasi
                MAP Pertamina di luar website ini.
              </p>
            </div>

            <div class="reg-actions">
              <BaseButton
                type="submit"
                variant="primary"
                size="lg"
                block
                :loading="isSubmitting"
              >
                Kirim Pengajuan Pendaftaran
              </BaseButton>
              <p class="reg-actions-note">
                Pengajuan tidak langsung mengaktifkan akun. Admin pangkalan akan
                memverifikasi data usaha Anda terlebih dahulu.
              </p>
            </div>
          </form>

          <div class="reg-card-footer">
            <span>Sudah memiliki akun?</span>
            <NuxtLink to="/login" class="reg-login-link">Masuk ke akun</NuxtLink>
          </div>
        </section>
      </div>

      <!-- Alat bantu demo & pengujian (dilipat agar form tetap fokus) -->
      <details class="reg-uat">
        <summary>
          <span class="reg-uat-title">Alat bantu demo &amp; pengujian</span>
          <span class="reg-uat-hint">Khusus lingkungan pengembangan</span>
          <svg xmlns="http://www.w3.org/2000/svg" class="reg-uat-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="m6 9 6 6 6-6"/>
          </svg>
        </summary>

        <div class="reg-uat-body">
          <div class="reg-uat-group">
            <span class="reg-uat-label">Isi cepat formulir</span>
            <div class="reg-uat-chips">
              <button type="button" class="reg-uat-chip" @click="autoFill('valid')">
                Data valid
              </button>
              <button type="button" class="reg-uat-chip reg-uat-chip-danger" @click="autoFill('duplicate_user')">
                Username duplikat
              </button>
              <button type="button" class="reg-uat-chip reg-uat-chip-warning" @click="autoFill('mismatch_pass')">
                Sandi berbeda
              </button>
            </div>
          </div>

          <div v-if="demoRoles.length > 0" class="reg-uat-group">
            <span class="reg-uat-label">Masuk akun demo</span>
            <div class="reg-demo-grid">
              <BaseButton
                v-for="role in demoRoles"
                :key="role"
                type="button"
                variant="secondary"
                size="sm"
                :loading="isDemoLoading && activeDemoRole === role"
                :disabled="isDemoLoading"
                @click="handleDemoLogin(role)"
              >
                {{ roleLabels[role] || role }}
              </BaseButton>
            </div>
            <p class="reg-demo-note">Sekali klik langsung masuk tanpa kata sandi.</p>
          </div>
        </div>
      </details>
    </main>

    <footer class="reg-footer">
      <div class="reg-footer-inner">
        <div class="reg-footer-brand">
          <span class="reg-footer-dot" aria-hidden="true"></span>
          <span><strong>Pangkalan LPG Berkah Jaya</strong> &bull; Mitra distribusi resmi LPG 3 kg &amp; Bright Gas</span>
        </div>
        <span class="reg-footer-meta">Layanan mitra 0812-3456-7890 &bull; Buka 07.00–17.00 WIB</span>
      </div>
    </footer>

    <ToastContainer />
  </div>
</template>

<style scoped>
/* ==========================================================================
   REGISTER PAGE — palet selaras landing page (emerald + zinc)
   ========================================================================== */

.register-page {
  --reg-bg: #FAFAFA;
  --reg-surface: #FFFFFF;
  --reg-ink: #09090B;
  --reg-ink-soft: #18181B;
  --reg-text: #27272A;
  --reg-text-soft: #3F3F46;
  --reg-muted: #52525B;
  --reg-muted-2: #71717A;
  --reg-subtle: #A1A1AA;
  --reg-border: #E4E4E7;
  --reg-border-soft: #F4F4F5;
  --reg-emerald: #059669;
  --reg-emerald-dark: #047857;
  --reg-emerald-bright: #34D399;
  --reg-emerald-soft: #D1FAE5;
  --reg-emerald-tint: #ECFDF5;
  --reg-danger: #DC2626;
  --reg-danger-soft: #FEF2F2;
  --reg-danger-border: #FCA5A5;
  --reg-slate-50: #F8FAFC;
  --reg-slate-100: #F1F5F9;
  --reg-slate-200: #E2E8F0;

  display: flex;
  flex-direction: column;
  min-height: 100vh;
  background:
    radial-gradient(720px 380px at 16% -8%, rgba(5, 150, 105, 0.10), transparent 62%),
    radial-gradient(620px 340px at 100% 0%, rgba(13, 148, 136, 0.07), transparent 58%),
    var(--reg-bg);
  color: var(--reg-text);
  font-family: 'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
  -webkit-font-smoothing: antialiased;
}

/* --------------------------------------------------------------------------
   Header
   -------------------------------------------------------------------------- */

.reg-header {
  position: sticky;
  top: 0;
  z-index: 40;
  background-color: rgba(255, 255, 255, 0.94);
  backdrop-filter: blur(12px);
  -webkit-backdrop-filter: blur(12px);
  border-bottom: 1px solid var(--reg-border);
}

.reg-header-inner {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  max-width: 1120px;
  height: 56px;
  margin: 0 auto;
  padding: 0 14px;
}

@media (min-width: 640px) {
  .reg-header-inner {
    height: 62px;
    padding: 0 20px;
    gap: 14px;
  }
}

@media (min-width: 1024px) {
  .reg-header-inner {
    padding: 0 24px;
  }
}

.reg-brand {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
  color: inherit;
  text-decoration: none;
}

.reg-brand-logo {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  border-radius: 9px;
  background-color: var(--reg-emerald);
  color: #FFFFFF;
  box-shadow: 0 2px 8px rgba(5, 150, 105, 0.25);
  flex-shrink: 0;
}

.reg-brand-logo svg {
  width: 17px;
  height: 17px;
}

@media (min-width: 640px) {
  .reg-brand-logo {
    width: 36px;
    height: 36px;
    border-radius: 10px;
  }

  .reg-brand-logo svg {
    width: 19px;
    height: 19px;
  }
}

.reg-brand-copy {
  display: flex;
  flex-direction: column;
  min-width: 0;
}

.reg-brand-name {
  font-size: 12px;
  font-weight: 800;
  line-height: 1.2;
  letter-spacing: -0.01em;
  color: var(--reg-ink);
  white-space: nowrap;
}

.reg-brand-accent {
  color: var(--reg-emerald);
}

.reg-brand-sub {
  display: none;
  margin-top: 1px;
  font-size: 10.5px;
  font-weight: 500;
  color: var(--reg-muted-2);
  white-space: nowrap;
}

@media (min-width: 480px) {
  .reg-brand-name {
    font-size: 13.5px;
  }
}

@media (min-width: 640px) {
  .reg-brand-name {
    font-size: 15px;
  }

  .reg-brand-sub {
    display: block;
  }
}

.reg-header-actions {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-shrink: 0;
}

.reg-header-question {
  display: none;
  font-size: 12px;
  font-weight: 500;
  color: var(--reg-muted-2);
}

@media (min-width: 480px) {
  .reg-header-question {
    display: inline;
  }
}

.reg-header-login {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  min-height: 34px;
  padding: 6px 12px;
  border-radius: 9px;
  background-color: var(--reg-ink);
  color: #FFFFFF;
  font-size: 12px;
  font-weight: 600;
  text-decoration: none;
  transition: background-color 150ms ease;
}

.reg-header-login svg {
  width: 13px;
  height: 13px;
}

.reg-header-login:hover {
  background-color: var(--reg-emerald);
  color: #FFFFFF;
}

@media (min-width: 640px) {
  .reg-header-login {
    min-height: 36px;
    padding: 7px 15px;
    font-size: 13px;
    border-radius: 10px;
  }
}

/* --------------------------------------------------------------------------
   Layout utama
   -------------------------------------------------------------------------- */

.reg-main {
  flex: 1 1 auto;
  width: 100%;
  max-width: 1120px;
  margin: 0 auto;
  padding: 18px 14px 28px;
}

@media (min-width: 640px) {
  .reg-main {
    padding: 26px 20px 34px;
  }
}

@media (min-width: 1024px) {
  .reg-main {
    padding: 38px 24px 42px;
  }
}

.reg-shell {
  display: grid;
  grid-template-columns: 1fr;
  gap: 18px;
  max-width: 720px;
  margin: 0 auto;
}

@media (min-width: 1024px) {
  .reg-shell {
    grid-template-columns: 0.88fr 1.12fr;
    align-items: start;
    gap: 24px;
    max-width: none;
  }
}

/* --------------------------------------------------------------------------
   Panel informasi mitra
   -------------------------------------------------------------------------- */

.reg-aside {
  display: none;
}

@media (min-width: 1024px) {
  .reg-aside {
    position: sticky;
    top: 86px;
    display: block;
    overflow: hidden;
    padding: 32px 30px;
    border-radius: 24px;
    background-color: var(--reg-ink);
    color: #FFFFFF;
    box-shadow: 0 26px 50px -34px rgba(9, 9, 11, 0.65);
  }

  .reg-aside::before {
    content: '';
    position: absolute;
    top: -120px;
    right: -110px;
    width: 320px;
    height: 320px;
    border-radius: 9999px;
    background: radial-gradient(circle, rgba(16, 185, 129, 0.30), transparent 68%);
    pointer-events: none;
  }
}

.reg-aside-inner {
  position: relative;
  z-index: 1;
}

.reg-aside-badge {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 4px 9px;
  border-radius: 9999px;
  background-color: rgba(16, 185, 129, 0.12);
  border: 1px solid rgba(52, 211, 153, 0.28);
  color: var(--reg-emerald-bright);
  font-size: 9.5px;
  font-weight: 700;
  letter-spacing: 0.06em;
  text-transform: uppercase;
}

.reg-aside-dot {
  width: 6px;
  height: 6px;
  border-radius: 9999px;
  background-color: var(--reg-emerald-bright);
}

.reg-aside-title {
  margin-top: 16px;
  font-size: 27px;
  font-weight: 800;
  line-height: 1.18;
  letter-spacing: -0.025em;
  color: #FFFFFF;
}

.reg-aside-desc {
  margin-top: 10px;
  font-size: 12.5px;
  line-height: 1.6;
  color: #A1A1AA;
}

.reg-benefits {
  display: flex;
  flex-direction: column;
  gap: 14px;
  margin-top: 24px;
  padding: 0;
  list-style: none;
}

.reg-benefit {
  display: flex;
  align-items: flex-start;
  gap: 10px;
}

.reg-benefit-icon {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 24px;
  margin-top: 1px;
  border-radius: 7px;
  background-color: rgba(16, 185, 129, 0.12);
  border: 1px solid rgba(52, 211, 153, 0.24);
  color: var(--reg-emerald-bright);
  flex-shrink: 0;
}

.reg-benefit-icon svg {
  width: 12px;
  height: 12px;
}

.reg-benefit strong {
  display: block;
  font-size: 12.5px;
  font-weight: 700;
  line-height: 1.35;
  color: #F4F4F5;
}

.reg-benefit span {
  display: block;
  margin-top: 2px;
  font-size: 11.5px;
  line-height: 1.45;
  color: #A1A1AA;
}

.reg-aside-meta {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
  margin-top: 24px;
  padding-top: 18px;
  border-top: 1px solid rgba(63, 63, 70, 0.55);
}

.reg-meta-item {
  display: flex;
  flex-direction: column;
  min-width: 0;
}

.reg-meta-val {
  font-size: 13.5px;
  font-weight: 800;
  color: #FFFFFF;
  line-height: 1.3;
}

.reg-meta-lbl {
  margin-top: 2px;
  font-size: 10.5px;
  color: #A1A1AA;
  line-height: 1.35;
}

.reg-aside-help {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  margin-top: 20px;
  padding: 11px 12px;
  border-radius: 10px;
  background-color: rgba(255, 255, 255, 0.04);
  border: 1px solid rgba(228, 228, 231, 0.12);
}

.reg-help-icon {
  color: var(--reg-emerald-bright);
  flex-shrink: 0;
}

.reg-help-icon svg {
  width: 14px;
  height: 14px;
}

.reg-aside-help p {
  font-size: 10.5px;
  line-height: 1.5;
  color: #A1A1AA;
}

.reg-aside-help strong {
  color: #E4E4E7;
  font-weight: 700;
}

/* --------------------------------------------------------------------------
   Kartu formulir
   -------------------------------------------------------------------------- */

.reg-card {
  padding: 18px 16px 20px;
  border: 1px solid var(--reg-border);
  border-radius: 18px;
  background-color: var(--reg-surface);
  box-shadow: 0 18px 45px -38px rgba(9, 9, 11, 0.45);
}

@media (min-width: 640px) {
  .reg-card {
    padding: 26px 24px 24px;
    border-radius: 22px;
  }
}

@media (min-width: 1024px) {
  .reg-card {
    padding: 30px 30px 26px;
    border-radius: 24px;
    box-shadow: 0 24px 55px -40px rgba(9, 9, 11, 0.5);
  }
}

.reg-card-eyebrow {
  display: inline-flex;
  align-items: center;
  padding: 3px 9px;
  border-radius: 9999px;
  background-color: var(--reg-emerald-tint);
  border: 1px solid #A7F3D0;
  color: var(--reg-emerald-dark);
  font-size: 9.5px;
  font-weight: 800;
  letter-spacing: 0.06em;
  text-transform: uppercase;
}

.reg-card-title {
  margin-top: 10px;
  font-size: 23px;
  font-weight: 800;
  line-height: 1.18;
  letter-spacing: -0.025em;
  color: var(--reg-ink);
}

@media (min-width: 640px) {
  .reg-card-title {
    font-size: 26px;
  }
}

@media (min-width: 1024px) {
  .reg-card-title {
    font-size: 27px;
  }
}

.reg-card-subtitle {
  margin-top: 6px;
  font-size: 12px;
  line-height: 1.55;
  color: var(--reg-muted-2);
}

@media (min-width: 640px) {
  .reg-card-subtitle {
    font-size: 12.5px;
  }
}

/* --------------------------------------------------------------------------
   Progres tahapan
   -------------------------------------------------------------------------- */

.reg-progress {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 6px;
  margin: 16px 0 20px;
  padding: 8px 10px;
  border: 1px solid var(--reg-slate-100);
  border-radius: 11px;
  background-color: var(--reg-slate-50);
  list-style: none;
}

.reg-progress-item {
  display: flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
}

.reg-progress-num {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 18px;
  height: 18px;
  border-radius: 9999px;
  background-color: #FFFFFF;
  border: 1px solid var(--reg-slate-200);
  color: var(--reg-muted-2);
  font-size: 9.5px;
  font-weight: 800;
  flex-shrink: 0;
}

.reg-progress-item-active .reg-progress-num {
  background-color: var(--reg-emerald-soft);
  border-color: #6EE7B7;
  color: var(--reg-emerald-dark);
}

.reg-progress-label {
  font-size: 9.5px;
  font-weight: 600;
  line-height: 1.25;
  color: var(--reg-muted-2);
}

.reg-progress-item-active .reg-progress-label {
  color: var(--reg-text-soft);
  font-weight: 700;
}

@media (min-width: 390px) {
  .reg-progress-label {
    font-size: 10px;
  }
}

@media (min-width: 640px) {
  .reg-progress {
    gap: 10px;
    padding: 9px 12px;
    margin: 18px 0 22px;
  }

  .reg-progress-label {
    font-size: 10.5px;
  }

  .reg-progress-num {
    width: 19px;
    height: 19px;
  }
}

/* --------------------------------------------------------------------------
   Alert error
   -------------------------------------------------------------------------- */

.reg-alert {
  display: flex;
  align-items: flex-start;
  gap: 9px;
  margin-bottom: 16px;
  padding: 11px 12px;
  border: 1px solid var(--reg-danger-border);
  border-radius: 10px;
  background-color: var(--reg-danger-soft);
  color: #B91C1C;
}

.reg-alert > svg {
  width: 16px;
  height: 16px;
  margin-top: 1px;
  flex-shrink: 0;
}

.reg-alert-body {
  display: flex;
  flex-direction: column;
  gap: 2px;
  font-size: 11.5px;
  line-height: 1.45;
}

.reg-alert-body strong {
  font-weight: 700;
}

/* --------------------------------------------------------------------------
   Form
   -------------------------------------------------------------------------- */

.reg-section + .reg-section {
  margin-top: 22px;
}

.reg-section-head {
  display: flex;
  align-items: center;
  gap: 7px;
  margin-bottom: 12px;
  padding-bottom: 8px;
  border-bottom: 1px solid var(--reg-border-soft);
}

.reg-section-num {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 20px;
  height: 20px;
  border-radius: 6px;
  background-color: var(--reg-emerald-tint);
  border: 1px solid #A7F3D0;
  color: var(--reg-emerald-dark);
  font-size: 10px;
  font-weight: 800;
  flex-shrink: 0;
}

.reg-section-label {
  font-size: 10px;
  font-weight: 800;
  letter-spacing: 0.055em;
  text-transform: uppercase;
  color: var(--reg-text-soft);
}

.reg-grid {
  display: grid;
  grid-template-columns: 1fr;
  gap: 14px;
}

@media (min-width: 640px) {
  .reg-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 15px 16px;
  }

  .reg-span-2 {
    grid-column: span 2;
  }
}

/* Penyelarasan komponen BaseInput dengan palet landing page */
.reg-form :deep(.form-group) {
  margin-bottom: 0;
}

.reg-form :deep(.form-label) {
  margin-bottom: 6px;
  font-size: 12px;
  font-weight: 700;
  color: var(--reg-text-soft);
}

.reg-form :deep(.required-star) {
  color: var(--reg-danger);
}

.reg-form :deep(.form-input) {
  height: 46px;
  padding: 0 12px;
  border: 1px solid var(--reg-border);
  border-radius: 10px;
  background-color: #FFFFFF;
  color: var(--reg-ink-soft);
  font-size: 13px;
  transition: border-color 150ms ease, box-shadow 150ms ease;
}

.reg-form :deep(.form-input::placeholder) {
  color: var(--reg-subtle);
}

.reg-form :deep(.form-input:focus) {
  border-color: var(--reg-emerald);
  box-shadow: 0 0 0 3px rgba(5, 150, 105, 0.14);
}

.reg-form :deep(.has-error .form-input) {
  border-color: var(--reg-danger-border);
}

.reg-form :deep(.has-error .form-input:focus) {
  box-shadow: 0 0 0 3px rgba(220, 38, 38, 0.12);
}

.reg-form :deep(.form-feedback) {
  margin-top: 5px;
  font-size: 11px;
  line-height: 1.4;
}

.reg-form :deep(.form-feedback.error) {
  color: var(--reg-danger);
  font-weight: 600;
}

.reg-form :deep(.form-feedback.helper) {
  color: var(--reg-muted-2);
}

/* Nota privasi */
.reg-privacy {
  display: flex;
  align-items: flex-start;
  gap: 9px;
  margin-top: 20px;
  padding: 11px 12px;
  border: 1px solid var(--reg-slate-200);
  border-radius: 10px;
  background-color: var(--reg-slate-50);
}

.reg-privacy-icon {
  color: var(--reg-emerald);
  flex-shrink: 0;
}

.reg-privacy-icon svg {
  width: 15px;
  height: 15px;
}

.reg-privacy p {
  font-size: 10.5px;
  line-height: 1.55;
  color: var(--reg-muted-2);
}

.reg-privacy strong {
  color: var(--reg-text-soft);
  font-weight: 700;
}

/* Tombol kirim */
.reg-actions {
  margin-top: 20px;
}

.reg-actions :deep(.btn) {
  border-radius: 12px;
}

.reg-actions :deep(.btn-primary) {
  height: 50px;
  background-color: var(--reg-emerald);
  font-size: 13.5px;
  font-weight: 700;
  letter-spacing: 0.005em;
  box-shadow: 0 10px 22px -12px rgba(5, 150, 105, 0.65);
}

.reg-actions :deep(.btn-primary:hover:not(:disabled)) {
  background-color: var(--reg-emerald-dark);
}

.reg-actions :deep(.btn:focus-visible) {
  outline-color: var(--reg-emerald);
}

.reg-actions-note {
  margin-top: 9px;
  font-size: 10.5px;
  line-height: 1.5;
  text-align: center;
  color: var(--reg-muted-2);
}

/* Footer kartu */
.reg-card-footer {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: center;
  gap: 4px;
  margin-top: 18px;
  padding-top: 14px;
  border-top: 1px solid var(--reg-border-soft);
  font-size: 12px;
  color: var(--reg-muted-2);
}

.reg-login-link {
  font-weight: 700;
  color: var(--reg-emerald);
  text-decoration: none;
}

.reg-login-link:hover {
  color: var(--reg-emerald-dark);
  text-decoration: underline;
  text-underline-offset: 3px;
}

/* --------------------------------------------------------------------------
   Alat bantu UAT
   -------------------------------------------------------------------------- */

.reg-uat {
  max-width: 720px;
  margin: 16px auto 0;
  border: 1px dashed #CBD5E1;
  border-radius: 13px;
  background-color: #FFFFFF;
}

@media (min-width: 1024px) {
  .reg-uat {
    max-width: none;
    margin-top: 20px;
  }
}

.reg-uat summary {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 11px 13px;
  cursor: pointer;
  list-style: none;
  color: #475569;
}

.reg-uat summary::-webkit-details-marker {
  display: none;
}

.reg-uat[open] summary {
  border-bottom: 1px dashed var(--reg-slate-200);
}

.reg-uat-title {
  font-size: 10.5px;
  font-weight: 800;
  letter-spacing: 0.045em;
  text-transform: uppercase;
}

.reg-uat-hint {
  display: none;
  margin-left: auto;
  font-size: 10px;
  font-weight: 500;
  color: #64748B;
}

.reg-uat-chevron {
  width: 15px;
  height: 15px;
  margin-left: auto;
  color: #94A3B8;
  transition: transform 150ms ease;
  flex-shrink: 0;
}

@media (min-width: 640px) {
  .reg-uat-hint {
    display: inline;
  }

  .reg-uat-chevron {
    margin-left: 0;
  }
}

.reg-uat[open] .reg-uat-chevron {
  transform: rotate(180deg);
}

.reg-uat-body {
  display: flex;
  flex-direction: column;
  gap: 14px;
  padding: 13px;
}

@media (min-width: 640px) {
  .reg-uat-body {
    flex-direction: row;
    gap: 24px;
  }

  .reg-uat-group {
    flex: 1 1 0;
  }
}

.reg-uat-group {
  min-width: 0;
}

.reg-uat-label {
  display: block;
  margin-bottom: 7px;
  font-size: 10px;
  font-weight: 700;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  color: #64748B;
}

.reg-uat-chips {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.reg-uat-chip {
  min-height: 32px;
  padding: 6px 10px;
  border: 1px solid var(--reg-slate-200);
  border-radius: 8px;
  background-color: var(--reg-slate-100);
  color: #1E293B;
  font-size: 11px;
  font-weight: 600;
  transition: background-color 150ms ease, border-color 150ms ease, color 150ms ease;
}

.reg-uat-chip:hover {
  border-color: var(--reg-emerald);
  background-color: var(--reg-emerald-tint);
  color: var(--reg-emerald-dark);
}

.reg-uat-chip-danger:hover {
  border-color: var(--reg-danger-border);
  background-color: var(--reg-danger-soft);
  color: var(--reg-danger);
}

.reg-uat-chip-warning:hover {
  border-color: #FED7AA;
  background-color: #FFF7ED;
  color: #9A3412;
}

.reg-demo-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 8px;
}

.reg-demo-grid :deep(.btn) {
  height: 36px;
  border-radius: 8px;
  font-size: 11.5px;
}

.reg-demo-grid :deep(.btn-secondary) {
  border-color: var(--reg-border);
  background-color: #FFFFFF;
  color: var(--reg-text);
}

.reg-demo-grid :deep(.btn-secondary:hover:not(:disabled)) {
  border-color: var(--reg-emerald);
  background-color: var(--reg-emerald-tint);
  color: var(--reg-emerald-dark);
}

.reg-demo-note {
  margin-top: 6px;
  font-size: 10px;
  color: var(--reg-muted-2);
}

/* --------------------------------------------------------------------------
   Footer halaman
   -------------------------------------------------------------------------- */

.reg-footer {
  margin-top: 28px;
  border-top: 1px solid var(--reg-border);
  background-color: #FFFFFF;
  padding: 15px 14px;
}

.reg-footer-inner {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
  max-width: 1120px;
  margin: 0 auto;
  font-size: 10.5px;
  line-height: 1.45;
  color: var(--reg-muted-2);
  text-align: center;
}

@media (min-width: 640px) {
  .reg-footer-inner {
    flex-direction: row;
    align-items: center;
    justify-content: space-between;
    padding: 0 6px;
    font-size: 11px;
    text-align: left;
  }
}

.reg-footer-brand {
  display: flex;
  align-items: center;
  gap: 6px;
}

.reg-footer-brand strong {
  color: var(--reg-text);
  font-weight: 700;
}

.reg-footer-dot {
  width: 6px;
  height: 6px;
  border-radius: 9999px;
  background-color: var(--reg-emerald);
  flex-shrink: 0;
}

.reg-footer-meta {
  color: var(--reg-muted-2);
}

/* Fokus keyboard */
.reg-brand:focus-visible,
.reg-header-login:focus-visible,
.reg-login-link:focus-visible,
.reg-uat summary:focus-visible,
.reg-uat-chip:focus-visible {
  outline: 2px solid var(--reg-emerald);
  outline-offset: 2px;
}
</style>
