<script setup lang="ts">
import type { UserRole } from '~/types/models'

definePageMeta({
  layout: false
})

const { login, demoLogin } = useAuth()
const { api } = useApi()
const { showSuccess, showError } = useNotification()

const identity = ref('')
const password = ref('')
const showPassword = ref(false)
const isLoading = ref(false)
const serverError = ref('')

const errors = reactive({
  identity: '',
  password: ''
})

const demoRoles = ref<UserRole[]>(['admin', 'karyawan', 'pengecer'])
const activeDemoRole = ref('')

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
    // Tetap gunakan daftar role demo standar
  }
})

function redirectByRole(role: string) {
  if (role === 'admin') {
    navigateTo('/admin')
  } else if (role === 'karyawan') {
    navigateTo('/staff')
  } else {
    navigateTo('/retailer')
  }
}

async function handleDemoLogin(role: UserRole) {
  if (isLoading.value) return
  isLoading.value = true
  activeDemoRole.value = role
  serverError.value = ''

  try {
    const loggedUser = await demoLogin(role)
    showSuccess(`Selamat datang kembali, ${loggedUser.name}!`, 'Masuk Berhasil')
    redirectByRole(loggedUser.role)
  } catch (err: any) {
    serverError.value = err.message || 'Terjadi kesalahan saat masuk demo.'
    showError(serverError.value, 'Gagal Masuk')
  } finally {
    isLoading.value = false
    activeDemoRole.value = ''
  }
}

function validate(): boolean {
  errors.identity = ''
  errors.password = ''
  serverError.value = ''
  let valid = true

  if (!identity.value.trim()) {
    errors.identity = 'Username atau email wajib diisi.'
    valid = false
  }

  if (!password.value) {
    errors.password = 'Kata sandi wajib diisi.'
    valid = false
  }

  return valid
}

async function handleLogin() {
  if (!validate()) return

  isLoading.value = true
  serverError.value = ''

  try {
    const loggedUser = await login(identity.value, password.value)
    showSuccess(`Selamat datang kembali, ${loggedUser.name}!`, 'Masuk Berhasil')
    redirectByRole(loggedUser.role)
  } catch (err: any) {
    serverError.value = err.message || 'Terjadi kesalahan saat masuk.'
    showError(serverError.value, 'Gagal Masuk')
  } finally {
    isLoading.value = false
  }
}
</script>

<template>
  <div class="login-page">
    <!-- Header publik, selaras dengan landing page dan halaman registrasi -->
    <header class="login-header">
      <div class="login-header-inner">
        <NuxtLink to="/" class="login-brand" aria-label="Kembali ke beranda Pangkalan LPG Berkah Jaya">
          <span class="login-brand-logo" aria-hidden="true">
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z"/>
            </svg>
          </span>
          <span class="login-brand-copy">
            <span class="login-brand-name">Pangkalan LPG <span class="login-brand-accent">Berkah Jaya</span></span>
            <span class="login-brand-sub">Agen Resmi Pertamina &bull; Mitra B2B</span>
          </span>
        </NuxtLink>

        <div class="login-header-actions">
          <span class="login-header-question">Belum punya akun?</span>
          <NuxtLink to="/register" class="login-header-action">
            <span>Daftar</span>
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="M5 12h14"/><path d="m12 5 7 7-7 7"/>
            </svg>
          </NuxtLink>
        </div>
      </div>
    </header>

    <main class="login-main">
      <div class="login-shell">
        <!-- Panel informasi portal (desktop) -->
        <aside class="login-aside" aria-label="Informasi portal pangkalan">
          <div class="login-aside-inner">
            <span class="login-aside-badge">
              <span class="login-aside-dot" aria-hidden="true"></span>
              Portal Mitra &amp; Operasional
            </span>

            <p class="login-aside-title">Satu akun untuk stok, pesanan, dan bon Anda.</p>
            <p class="login-aside-desc">
              Masuk sesuai peran Anda untuk memantau operasional pangkalan
              atau mengelola pesanan usaha dengan lebih ringkas.
            </p>

            <ul class="login-benefits">
              <li class="login-benefit">
                <span class="login-benefit-icon" aria-hidden="true">
                  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
                    <polyline points="20 6 9 17 4 12"/>
                  </svg>
                </span>
                <div>
                  <strong>Akses sesuai peran</strong>
                  <span>Admin, karyawan, dan pengecer melihat menu serta data sesuai kewenangannya.</span>
                </div>
              </li>

              <li class="login-benefit">
                <span class="login-benefit-icon" aria-hidden="true">
                  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
                    <polyline points="20 6 9 17 4 12"/>
                  </svg>
                </span>
                <div>
                  <strong>Pesanan terlacak</strong>
                  <span>Status pengajuan, konfirmasi, hingga serah-terima terlihat jelas.</span>
                </div>
              </li>

              <li class="login-benefit">
                <span class="login-benefit-icon" aria-hidden="true">
                  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
                    <polyline points="20 6 9 17 4 12"/>
                  </svg>
                </span>
                <div>
                  <strong>Catatan bon transparan</strong>
                  <span>Riwayat transaksi dan sisa pembayaran tersaji dalam satu portal.</span>
                </div>
              </li>
            </ul>

            <div class="login-aside-meta">
              <div class="login-meta-item">
                <span class="login-meta-val">3 Peran</span>
                <span class="login-meta-lbl">Admin, karyawan &amp; pengecer</span>
              </div>
              <div class="login-meta-item">
                <span class="login-meta-val">07.00–17.00</span>
                <span class="login-meta-lbl">Jam layanan pangkalan</span>
              </div>
            </div>

            <div class="login-aside-help">
              <span class="login-help-icon" aria-hidden="true">
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
                </svg>
              </span>
              <p>
                Butuh bantuan masuk?<br>
                <strong>0812-3456-7890</strong> &bull; 07.00–17.00 WIB
              </p>
            </div>
          </div>
        </aside>

        <!-- Kartu formulir masuk -->
        <section class="login-card" aria-labelledby="login-title">
          <div class="login-card-head">
            <span class="login-card-eyebrow">Masuk Portal</span>
            <h1 id="login-title" class="login-card-title">Masuk ke Sistem Pangkalan</h1>
            <p class="login-card-subtitle">
              Gunakan username atau email akun yang telah terdaftar.
            </p>
          </div>

          <!-- Alert Error Banner jika kredensial/status ditolak -->
          <div v-if="serverError" class="login-alert" role="alert">
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/>
              <line x1="12" x2="12" y1="9" y2="13"/>
              <line x1="12" x2="12.01" y1="17" y2="17"/>
            </svg>
            <div class="login-alert-body">
              <strong>Gagal masuk.</strong>
              <span>{{ serverError }}</span>
            </div>
          </div>

          <form class="login-form" novalidate @submit.prevent="handleLogin">
            <BaseInput
              v-model="identity"
              label="Username atau Email"
              placeholder="admin / nama_pengguna"
              :error-text="errors.identity"
              required
            />

            <div class="login-password-wrap">
              <BaseInput
                v-model="password"
                :type="showPassword ? 'text' : 'password'"
                label="Kata Sandi"
                placeholder="Masukkan kata sandi..."
                :error-text="errors.password"
                required
              />
              <button
                type="button"
                class="login-toggle-pass"
                :aria-pressed="showPassword"
                :aria-label="showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'"
                @click="showPassword = !showPassword"
              >
                {{ showPassword ? 'Sembunyikan' : 'Lihat' }}
              </button>
            </div>

            <div class="login-actions">
              <BaseButton
                type="submit"
                variant="primary"
                size="lg"
                block
                :loading="isLoading"
              >
                Masuk Sekarang
              </BaseButton>
              <p class="login-actions-note">
                Pastikan Anda menggunakan akun milik sendiri dan tidak membagikan kata sandi.
              </p>
            </div>
          </form>

          <div class="login-pending-note">
            <span class="login-pending-icon" aria-hidden="true">
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <circle cx="12" cy="12" r="10"/>
                <polyline points="12 6 12 12 16 14"/>
              </svg>
            </span>
            <p>
              Akun pengecer baru dapat masuk setelah pendaftaran
              <strong>disetujui admin pangkalan</strong>.
            </p>
          </div>

          <div class="login-card-footer">
            <span>Belum memiliki akun?</span>
            <NuxtLink to="/register" class="login-register-link">Daftar sebagai Pengecer</NuxtLink>
          </div>
        </section>
      </div>

      <!-- Akun demo & pengujian (dilipat agar form tetap fokus) -->
      <details class="login-uat">
        <summary>
          <span class="login-uat-title">Akses demo &amp; pengujian</span>
          <span class="login-uat-hint">Khusus lingkungan pengembangan</span>
          <svg xmlns="http://www.w3.org/2000/svg" class="login-uat-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="m6 9 6 6 6-6"/>
          </svg>
        </summary>

        <div class="login-uat-body">
          <div v-if="demoRoles.length > 0" class="login-demo-group">
            <span class="login-uat-label">Masuk sebagai akun demo</span>
            <div class="login-demo-grid">
              <BaseButton
                v-for="role in demoRoles"
                :key="role"
                type="button"
                variant="secondary"
                size="sm"
                :loading="isLoading && activeDemoRole === role"
                :disabled="isLoading"
                @click="handleDemoLogin(role)"
              >
                {{ roleLabels[role] || role }}
              </BaseButton>
            </div>
            <p class="login-demo-note">Sekali klik langsung masuk tanpa kata sandi.</p>
          </div>
        </div>
      </details>
    </main>

    <footer class="login-footer">
      <div class="login-footer-inner">
        <div class="login-footer-brand">
          <span class="login-footer-dot" aria-hidden="true"></span>
          <span><strong>Pangkalan LPG Berkah Jaya</strong> &bull; Mitra distribusi resmi LPG 3 kg &amp; Bright Gas</span>
        </div>
        <span class="login-footer-meta">Layanan mitra 0812-3456-7890 &bull; Buka 07.00–17.00 WIB</span>
      </div>
    </footer>

    <ToastContainer />
  </div>
</template>

<style scoped>
/* ==========================================================================
   LOGIN PAGE — palet selaras landing page & halaman registrasi
   ========================================================================== */

.login-page {
  --login-bg: #FAFAFA;
  --login-surface: #FFFFFF;
  --login-ink: #09090B;
  --login-ink-soft: #18181B;
  --login-text: #18181B;
  --login-text-soft: #3F3F46;
  --login-muted: #52525B;
  --login-muted-2: #71717A;
  --login-subtle: #A1A1AA;
  --login-border: #E4E4E7;
  --login-border-soft: #F4F4F5;
  --login-emerald: #059669;
  --login-emerald-dark: #047857;
  --login-emerald-bright: #34D399;
  --login-emerald-soft: #D1FAE5;
  --login-emerald-tint: #ECFDF5;
  --login-danger: #DC2626;
  --login-danger-soft: #FEF2F2;
  --login-danger-border: #FCA5A5;
  --login-slate-50: #F8FAFC;
  --login-slate-100: #F1F5F9;
  --login-slate-200: #E2E8F0;

  display: flex;
  flex-direction: column;
  min-height: 100vh;
  background-color: var(--login-bg);
  color: var(--login-text);
  font-family: 'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
  -webkit-font-smoothing: antialiased;
}

/* --------------------------------------------------------------------------
   Header
   -------------------------------------------------------------------------- */

.login-header {
  position: sticky;
  top: 0;
  z-index: 40;
  background-color: rgba(255, 255, 255, 0.96);
  backdrop-filter: blur(12px);
  -webkit-backdrop-filter: blur(12px);
  border-bottom: 1px solid var(--login-border);
}

.login-header-inner {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  max-width: 1140px;
  height: 54px;
  margin: 0 auto;
  padding: 0 14px;
}

@media (min-width: 640px) {
  .login-header-inner {
    height: 62px;
    padding: 0 20px;
    gap: 14px;
  }
}

@media (min-width: 1024px) {
  .login-header-inner {
    padding: 0 24px;
  }
}

.login-brand {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
  color: inherit;
  text-decoration: none;
}

.login-brand-logo {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  border-radius: 9px;
  background-color: var(--login-emerald);
  color: #FFFFFF;
  box-shadow: 0 2px 8px rgba(5, 150, 105, 0.25);
  flex-shrink: 0;
}

.login-brand-logo svg {
  width: 17px;
  height: 17px;
}

@media (min-width: 640px) {
  .login-brand-logo {
    width: 36px;
    height: 36px;
    border-radius: 10px;
  }

  .login-brand-logo svg {
    width: 19px;
    height: 19px;
  }
}

.login-brand-copy {
  display: flex;
  flex-direction: column;
  min-width: 0;
}

.login-brand-name {
  font-size: 12px;
  font-weight: 800;
  line-height: 1.2;
  letter-spacing: -0.01em;
  color: var(--login-ink);
  white-space: nowrap;
}

.login-brand-accent {
  color: var(--login-emerald);
}

.login-brand-sub {
  display: none;
  margin-top: 1px;
  font-size: 10.5px;
  font-weight: 500;
  color: var(--login-muted-2);
  white-space: nowrap;
}

@media (min-width: 480px) {
  .login-brand-name {
    font-size: 13.5px;
  }
}

@media (min-width: 640px) {
  .login-brand-name {
    font-size: 15px;
  }

  .login-brand-sub {
    display: block;
  }
}

.login-header-actions {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-shrink: 0;
}

.login-header-question {
  display: none;
  font-size: 12px;
  font-weight: 500;
  color: var(--login-muted-2);
}

@media (min-width: 480px) {
  .login-header-question {
    display: inline;
  }
}

.login-header-action {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  min-height: 34px;
  padding: 6px 12px;
  border-radius: 9px;
  background-color: var(--login-ink);
  color: #FFFFFF;
  font-size: 12px;
  font-weight: 600;
  text-decoration: none;
  transition: background-color 150ms ease;
}

.login-header-action svg {
  width: 13px;
  height: 13px;
}

.login-header-action:hover {
  background-color: var(--login-emerald);
  color: #FFFFFF;
}

@media (min-width: 640px) {
  .login-header-action {
    min-height: 36px;
    padding: 7px 15px;
    font-size: 13px;
    border-radius: 10px;
  }
}

/* --------------------------------------------------------------------------
   Layout utama
   -------------------------------------------------------------------------- */

.login-main {
  flex: 1 1 auto;
  width: 100%;
  max-width: 1140px;
  margin: 0 auto;
  padding: 18px 14px 28px;
}

@media (min-width: 640px) {
  .login-main {
    padding: 26px 20px 34px;
  }
}

@media (min-width: 1024px) {
  .login-main {
    padding: 46px 24px 42px;
  }
}

.login-shell {
  display: grid;
  grid-template-columns: 1fr;
  gap: 18px;
  max-width: 560px;
  margin: 0 auto;
}

@media (min-width: 1024px) {
  .login-shell {
    grid-template-columns: 0.92fr 1.08fr;
    align-items: center;
    gap: 24px;
    max-width: none;
  }
}

/* --------------------------------------------------------------------------
   Panel informasi portal
   -------------------------------------------------------------------------- */

.login-aside {
  position: relative;
  overflow: hidden;
  padding: 22px 20px;
  border-radius: 20px;
  background: linear-gradient(135deg, #059669 0%, #0D9488 100%);
  color: #FFFFFF;
  box-shadow: 0 18px 34px -24px rgba(5, 150, 105, 0.65);
}

@media (min-width: 1024px) {
  .login-aside {
    padding: 38px 34px;
    border-radius: 28px;
    background: linear-gradient(145deg, #09090B 0%, #18181B 66%, #064E3B 140%);
    box-shadow: 0 26px 50px -34px rgba(9, 9, 11, 0.65);
  }

  .login-aside::before {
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

  .login-aside::after {
    content: '';
    position: absolute;
    bottom: -140px;
    left: -100px;
    width: 260px;
    height: 260px;
    border-radius: 9999px;
    background: radial-gradient(circle, rgba(13, 148, 136, 0.16), transparent 70%);
    pointer-events: none;
  }
}

.login-aside {
  position: relative;
}

.login-aside-inner {
  position: relative;
  z-index: 1;
}

.login-aside-badge {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 4px 9px;
  border-radius: 9999px;
  background-color: rgba(16, 185, 129, 0.12);
  border: 1px solid rgba(52, 211, 153, 0.28);
  color: var(--login-emerald-bright);
  font-size: 9.5px;
  font-weight: 700;
  letter-spacing: 0.06em;
  text-transform: uppercase;
}

.login-aside-dot {
  width: 6px;
  height: 6px;
  border-radius: 9999px;
  background-color: var(--login-emerald-bright);
}

.login-aside-title {
  margin-top: 12px;
  font-size: 23px;
  font-weight: 800;
  line-height: 1.18;
  letter-spacing: -0.025em;
  color: #FFFFFF;
}

@media (min-width: 640px) {
  .login-aside {
    padding: 26px 28px;
  }

  .login-aside-title {
    max-width: 28rem;
    font-size: 27px;
  }
}

@media (max-width: 1023px) {
  .login-benefits,
  .login-aside-meta,
  .login-aside-help {
    display: none;
  }
}

.login-aside-desc {
  margin-top: 10px;
  font-size: 12.5px;
  line-height: 1.6;
  color: #A1A1AA;
}

.login-benefits {
  display: flex;
  flex-direction: column;
  gap: 14px;
  margin-top: 26px;
  padding: 0;
  list-style: none;
}

.login-benefit {
  display: flex;
  align-items: flex-start;
  gap: 10px;
}

.login-benefit-icon {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 24px;
  margin-top: 1px;
  border-radius: 7px;
  background-color: rgba(16, 185, 129, 0.12);
  border: 1px solid rgba(52, 211, 153, 0.24);
  color: var(--login-emerald-bright);
  flex-shrink: 0;
}

.login-benefit-icon svg {
  width: 12px;
  height: 12px;
}

.login-benefit strong {
  display: block;
  font-size: 12.5px;
  font-weight: 700;
  line-height: 1.35;
  color: #F4F4F5;
}

.login-benefit span {
  display: block;
  margin-top: 2px;
  font-size: 11.5px;
  line-height: 1.45;
  color: #A1A1AA;
}

.login-aside-meta {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
  margin-top: 26px;
  padding-top: 18px;
  border-top: 1px solid rgba(63, 63, 70, 0.55);
}

.login-meta-item {
  display: flex;
  flex-direction: column;
  min-width: 0;
}

.login-meta-val {
  font-size: 13.5px;
  font-weight: 800;
  color: #FFFFFF;
  line-height: 1.3;
}

.login-meta-lbl {
  margin-top: 2px;
  font-size: 10.5px;
  color: #A1A1AA;
  line-height: 1.35;
}

.login-aside-help {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  margin-top: 20px;
  padding: 11px 12px;
  border-radius: 10px;
  background-color: rgba(255, 255, 255, 0.04);
  border: 1px solid rgba(228, 228, 231, 0.12);
}

.login-help-icon {
  color: var(--login-emerald-bright);
  flex-shrink: 0;
}

.login-help-icon svg {
  width: 14px;
  height: 14px;
}

.login-aside-help p {
  font-size: 10.5px;
  line-height: 1.5;
  color: #A1A1AA;
}

.login-aside-help strong {
  color: #E4E4E7;
  font-weight: 700;
}

/* --------------------------------------------------------------------------
   Kartu formulir
   -------------------------------------------------------------------------- */

.login-card {
  padding: 24px 18px 22px;
  border: 1px solid #E4E4E7;
  border-radius: 22px;
  background-color: var(--login-surface);
  box-shadow: 0 16px 44px -34px rgba(9, 9, 11, 0.38), 0 2px 8px rgba(9, 9, 11, 0.04);
}

@media (min-width: 640px) {
  .login-card {
    padding: 28px 26px 24px;
    border-radius: 22px;
  }
}

@media (min-width: 1024px) {
  .login-card {
    padding: 30px 30px 26px;
    border-radius: 24px;
    box-shadow: 0 24px 55px -40px rgba(9, 9, 11, 0.5);
  }
}

.login-card-eyebrow {
  display: inline-flex;
  align-items: center;
  padding: 3px 9px;
  border-radius: 9999px;
  background-color: var(--login-emerald-tint);
  border: 1px solid #A7F3D0;
  color: var(--login-emerald-dark);
  font-size: 9.5px;
  font-weight: 800;
  letter-spacing: 0.06em;
  text-transform: uppercase;
}

.login-card-title {
  margin-top: 10px;
  font-size: 23px;
  font-weight: 800;
  line-height: 1.18;
  letter-spacing: -0.025em;
  color: var(--login-ink);
}

@media (min-width: 640px) {
  .login-card-title {
    font-size: 26px;
  }
}

.login-card-subtitle {
  margin-top: 6px;
  font-size: 12px;
  line-height: 1.55;
  color: var(--login-muted-2);
}

@media (min-width: 640px) {
  .login-card-subtitle {
    font-size: 12.5px;
  }
}

/* --------------------------------------------------------------------------
   Alert error
   -------------------------------------------------------------------------- */

.login-alert {
  display: flex;
  align-items: flex-start;
  gap: 9px;
  margin-top: 16px;
  padding: 11px 12px;
  border: 1px solid var(--login-danger-border);
  border-radius: 10px;
  background-color: var(--login-danger-soft);
  color: #B91C1C;
}

.login-alert > svg {
  width: 16px;
  height: 16px;
  margin-top: 1px;
  flex-shrink: 0;
}

.login-alert-body {
  display: flex;
  flex-direction: column;
  gap: 2px;
  font-size: 11.5px;
  line-height: 1.45;
}

.login-alert-body strong {
  font-weight: 700;
}

/* --------------------------------------------------------------------------
   Form
   -------------------------------------------------------------------------- */

.login-form {
  display: flex;
  flex-direction: column;
  gap: 15px;
  margin-top: 20px;
}

/* Penyelarasan komponen BaseInput dengan palet landing page */
.login-form :deep(.form-group) {
  margin-bottom: 0;
}

.login-form :deep(.form-label) {
  margin-bottom: 6px;
  font-size: 12px;
  font-weight: 700;
  color: var(--login-text-soft);
}

.login-form :deep(.required-star) {
  color: var(--login-danger);
}

.login-form :deep(.form-input) {
  height: 46px;
  padding: 0 12px;
  border: 1px solid var(--login-border);
  border-radius: 10px;
  background-color: #FFFFFF;
  color: var(--login-ink-soft);
  font-size: 13px;
  transition: border-color 150ms ease, box-shadow 150ms ease;
}

.login-form :deep(.form-input::placeholder) {
  color: var(--login-subtle);
}

.login-form :deep(.form-input:focus) {
  border-color: var(--login-emerald);
  box-shadow: 0 0 0 3px rgba(5, 150, 105, 0.14);
}

.login-form :deep(.has-error .form-input) {
  border-color: var(--login-danger-border);
}

.login-form :deep(.has-error .form-input:focus) {
  box-shadow: 0 0 0 3px rgba(220, 38, 38, 0.12);
}

.login-form :deep(.form-feedback) {
  margin-top: 5px;
  font-size: 11px;
  line-height: 1.4;
}

.login-form :deep(.form-feedback.error) {
  color: var(--login-danger);
  font-weight: 600;
}

.login-form :deep(.form-feedback.helper) {
  color: var(--login-muted-2);
}

/* Field kata sandi + tombol lihat */
.login-password-wrap {
  position: relative;
}

.login-password-wrap :deep(.form-input) {
  padding-right: 78px;
}

.login-toggle-pass {
  position: absolute;
  top: 35px;
  right: 7px;
  z-index: 1;
  padding: 4px 7px;
  border-radius: 6px;
  background-color: transparent;
  color: var(--login-emerald);
  font-size: 10.5px;
  font-weight: 700;
  line-height: 1.3;
  transition: background-color 150ms ease, color 150ms ease;
}

.login-toggle-pass:hover {
  background-color: var(--login-emerald-tint);
  color: var(--login-emerald-dark);
}

.login-toggle-pass:focus-visible {
  outline: 2px solid var(--login-emerald);
  outline-offset: 1px;
}

/* Tombol masuk */
.login-actions {
  margin-top: 4px;
}

.login-actions :deep(.btn) {
  border-radius: 12px;
}

.login-actions :deep(.btn-primary) {
  height: 50px;
  background-color: var(--login-emerald);
  font-size: 13.5px;
  font-weight: 700;
  letter-spacing: 0.005em;
  box-shadow: 0 10px 22px -12px rgba(5, 150, 105, 0.65);
}

.login-actions :deep(.btn-primary:hover:not(:disabled)) {
  background-color: var(--login-emerald-dark);
}

.login-actions :deep(.btn:focus-visible) {
  outline-color: var(--login-emerald);
}

.login-actions-note {
  margin-top: 9px;
  font-size: 10.5px;
  line-height: 1.5;
  text-align: center;
  color: var(--login-muted-2);
}

/* Catatan akun pending */
.login-pending-note {
  display: flex;
  align-items: flex-start;
  gap: 9px;
  margin-top: 18px;
  padding: 11px 12px;
  border: 1px solid #FED7AA;
  border-radius: 10px;
  background-color: #FFF7ED;
}

.login-pending-icon {
  color: #C2410C;
  flex-shrink: 0;
}

.login-pending-icon svg {
  width: 15px;
  height: 15px;
}

.login-pending-note p {
  font-size: 10.5px;
  line-height: 1.55;
  color: #9A3412;
}

.login-pending-note strong {
  font-weight: 700;
}

/* Footer kartu */
.login-card-footer {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: center;
  gap: 4px;
  margin-top: 18px;
  padding-top: 14px;
  border-top: 1px solid var(--login-border-soft);
  font-size: 12px;
  color: var(--login-muted-2);
}

.login-register-link {
  font-weight: 700;
  color: var(--login-emerald);
  text-decoration: none;
}

.login-register-link:hover {
  color: var(--login-emerald-dark);
  text-decoration: underline;
  text-underline-offset: 3px;
}

/* --------------------------------------------------------------------------
   Akun demo & pengujian
   -------------------------------------------------------------------------- */

.login-uat {
  max-width: 560px;
  margin: 16px auto 0;
  border: 1px dashed #CBD5E1;
  border-radius: 13px;
  background-color: #FFFFFF;
}

@media (min-width: 1024px) {
  .login-uat {
    max-width: none;
    margin-top: 20px;
  }
}

.login-uat summary {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 11px 13px;
  cursor: pointer;
  list-style: none;
  color: #475569;
}

.login-uat summary::-webkit-details-marker {
  display: none;
}

.login-uat[open] summary {
  border-bottom: 1px dashed var(--login-slate-200);
}

.login-uat-title {
  font-size: 10.5px;
  font-weight: 800;
  letter-spacing: 0.045em;
  text-transform: uppercase;
}

.login-uat-hint {
  display: none;
  margin-left: auto;
  font-size: 10px;
  font-weight: 500;
  color: #64748B;
}

.login-uat-chevron {
  width: 15px;
  height: 15px;
  margin-left: auto;
  color: #94A3B8;
  transition: transform 150ms ease;
  flex-shrink: 0;
}

@media (min-width: 640px) {
  .login-uat-hint {
    display: inline;
  }

  .login-uat-chevron {
    margin-left: 0;
  }
}

.login-uat[open] .login-uat-chevron {
  transform: rotate(180deg);
}

.login-uat-body {
  padding: 13px;
}

.login-demo-group {
  min-width: 0;
}

.login-uat-label {
  display: block;
  margin-bottom: 7px;
  font-size: 10px;
  font-weight: 700;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  color: #64748B;
}

.login-demo-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 8px;
  max-width: 420px;
}

.login-demo-grid :deep(.btn) {
  height: 36px;
  border-radius: 8px;
  font-size: 11.5px;
}

.login-demo-grid :deep(.btn-secondary) {
  border-color: var(--login-border);
  background-color: #FFFFFF;
  color: var(--login-text);
}

.login-demo-grid :deep(.btn-secondary:hover:not(:disabled)) {
  border-color: var(--login-emerald);
  background-color: var(--login-emerald-tint);
  color: var(--login-emerald-dark);
}

.login-demo-note {
  margin-top: 6px;
  font-size: 10px;
  color: var(--login-muted-2);
}

/* --------------------------------------------------------------------------
   Footer halaman
   -------------------------------------------------------------------------- */

.login-footer {
  margin-top: 28px;
  border-top: 1px solid var(--login-border);
  background-color: #FFFFFF;
  padding: 15px 14px;
}

.login-footer-inner {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
  max-width: 1140px;
  margin: 0 auto;
  font-size: 10.5px;
  line-height: 1.45;
  color: var(--login-muted-2);
  text-align: center;
}

@media (min-width: 640px) {
  .login-footer-inner {
    flex-direction: row;
    align-items: center;
    justify-content: space-between;
    padding: 0 6px;
    font-size: 11px;
    text-align: left;
  }
}

.login-footer-brand {
  display: flex;
  align-items: center;
  gap: 6px;
}

.login-footer-brand strong {
  color: var(--login-text);
  font-weight: 700;
}

.login-footer-dot {
  width: 6px;
  height: 6px;
  border-radius: 9999px;
  background-color: var(--login-emerald);
  flex-shrink: 0;
}

.login-footer-meta {
  color: var(--login-muted-2);
}

/* Fokus keyboard */
.login-brand:focus-visible,
.login-header-action:focus-visible,
.login-register-link:focus-visible,
.login-uat summary:focus-visible {
  outline: 2px solid var(--login-emerald);
  outline-offset: 2px;
}
</style>
