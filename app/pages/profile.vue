<script setup lang="ts">
import type { Order } from '~/types/orders'

const { currentUser, isAdmin, isStaff, changePassword, updateProfile, logout } = useAuth()
const { orders, ordersLoaded } = useOrders()
const { openComplaintsCount } = useRetailerPortal()
const { showSuccess, showError } = useNotification()

definePageMeta({
  layout: false
})

const currentLayout = computed(() => {
  if (isAdmin.value) return 'admin'
  if (isStaff.value) return 'staff'
  return 'retailer'
})

const isRetailer = computed(() => currentUser.value?.role === 'pengecer')

const retailerOrders = computed(() => currentUser.value?.role === 'pengecer'
  ? orders.value.filter(order => order.retailer_id === currentUser.value?.id)
  : [])

const retailerActivityItems = computed(() => {
  const countByStatus = (status: Order['status']) =>
    retailerOrders.value.filter(order => order.status === status).length
  const unpaidCount = retailerOrders.value.filter(order =>
    order.sale?.payment_status === 'BELUM_DIBAYAR' ||
    order.sale?.payment_status === 'DIBAYAR_SEBAGIAN'
  ).length

  return [
    { label: 'Menunggu', icon: 'clock', count: ordersLoaded.value ? countByStatus('MENUNGGU_KONFIRMASI') : '–', to: '/retailer/orders?status=MENUNGGU_KONFIRMASI' },
    { label: 'Diproses', icon: 'package', count: ordersLoaded.value ? countByStatus('DIKONFIRMASI') : '–', to: '/retailer/orders?status=DIKONFIRMASI' },
    { label: 'Selesai', icon: 'check-double', count: ordersLoaded.value ? countByStatus('SELESAI') : '–', to: '/retailer/orders?status=SELESAI' },
    { label: 'Tagihan', icon: 'wallet', count: ordersLoaded.value ? unpaidCount : '–', to: '/retailer/receivables' },
    { label: 'Komplain', icon: 'chat', count: openComplaintsCount.value, to: '/retailer/complaints' }
  ]
})

const staffQuickLinks = [
  { label: 'Pesanan Masuk', description: 'Konfirmasi dan proses pesanan pelanggan.', icon: 'inbox', to: '/staff/orders' },
  { label: 'Penjualan Langsung', description: 'Catat transaksi penjualan di pangkalan.', icon: 'cart', to: '/staff/sales/direct' },
  { label: 'Pencatatan Bon', description: 'Kelola tagihan dan pembayaran pelanggan.', icon: 'wallet', to: '/staff/payments' },
  { label: 'Stok Terkini', description: 'Pantau ketersediaan tabung dan aksesoris.', icon: 'package', to: '/staff/inventory' },
  { label: 'Catat Pasokan', description: 'Terima kiriman pasokan dari agen.', icon: 'truck', to: '/staff/inventory/receipts' }
]

const adminQuickLinks = [
  { label: 'Kelola Pesanan', description: 'Pantau dan proses seluruh pesanan masuk.', icon: 'inbox', to: '/admin/orders' },
  { label: 'Stok & Inventaris', description: 'Periksa ketersediaan dan pergerakan stok.', icon: 'package', to: '/admin/inventory' },
  { label: 'Laporan Penjualan', description: 'Lihat rekap transaksi dan performa penjualan.', icon: 'bar-chart', to: '/admin/reports/sales' },
  { label: 'Kelola Pengguna', description: 'Atur akses akun karyawan dan pengecer.', icon: 'users', to: '/admin/users' },
  { label: 'Audit Log', description: 'Telusuri riwayat aktivitas penting sistem.', icon: 'history', to: '/admin/audit-logs' }
]

const roleMeta = computed(() => {
  switch (currentUser.value?.role) {
    case 'pengecer':
      return {
        accountLabel: 'Akun Mitra Pengecer',
        description: 'Kelola identitas usaha, alamat pengantaran, dan keamanan akses akun pangkalan Anda.',
        heroLabel: 'Mitra Pengecer B2B',
        chipLabel: 'Pengecer B2B',
        subtitleFallback: 'Mitra Pengecer',
        icon: 'store'
      }
    case 'karyawan':
      return {
        accountLabel: 'Akun Karyawan',
        description: 'Kelola identitas petugas, kontak aktif, dan keamanan akses akun operasional Anda.',
        heroLabel: 'Karyawan Operasional',
        chipLabel: 'Karyawan',
        subtitleFallback: 'Petugas Operasional Pangkalan',
        icon: 'wrench'
      }
    default:
      return {
        accountLabel: 'Akun Administrator',
        description: 'Kelola identitas administrator dan keamanan akses sistem pangkalan.',
        heroLabel: 'Administrator Pangkalan',
        chipLabel: 'Admin / Pemilik',
        subtitleFallback: 'Pemilik Pangkalan LPG',
        icon: 'shield'
      }
  }
})

const backLink = computed(() => {
  switch (currentUser.value?.role) {
    case 'pengecer':
      return { to: '/retailer/catalog', label: 'Katalog LPG' }
    case 'karyawan':
      return { to: '/staff', label: 'Dashboard Tugas' }
    default:
      return { to: '/admin', label: 'Dashboard Admin' }
  }
})

const quickSectionMeta = computed(() => {
  if (isRetailer.value) {
    return {
      title: 'Ringkasan Transaksi',
      subtitle: 'Pantau aktivitas pesanan, tagihan, dan komplain Anda.',
      linkLabel: 'Lihat Semua Pesanan',
      linkTo: '/retailer/orders'
    }
  }
  if (isStaff.value) {
    return {
      title: 'Akses Cepat Operasional',
      subtitle: 'Pintasan menu yang sering digunakan saat bertugas.',
      linkLabel: 'Buka Dashboard',
      linkTo: '/staff'
    }
  }
  return {
    title: 'Akses Cepat Admin',
    subtitle: 'Pintasan ke modul pengelolaan pangkalan.',
    linkLabel: 'Buka Panel Admin',
    linkTo: '/admin'
  }
})

const accountStatus = computed(() => {
  const raw = currentUser.value?.status?.toUpperCase() || ''
  const labels: Record<string, string> = {
    ACTIVE: 'Aktif',
    AKTIF: 'Aktif',
    PENDING: 'Menunggu Persetujuan',
    REJECTED: 'Ditolak',
    INACTIVE: 'Nonaktif',
    NONAKTIF: 'Nonaktif'
  }
  const tone = raw === 'ACTIVE' || raw === 'AKTIF'
    ? 'success'
    : raw === 'PENDING'
      ? 'warning'
      : raw === 'REJECTED'
        ? 'danger'
        : 'neutral'

  return { label: labels[raw] || raw || '-', tone }
})

// State Edit Profil
const isEditingProfile = ref(false)
const profileForm = reactive({
  name: '',
  business_name: '',
  contact: '',
  email: '',
  address: ''
})
const isSavingProfile = ref(false)

// Inisialisasi data form profil
watch(currentUser, (u) => {
  if (u) {
    profileForm.name = u.name
    profileForm.business_name = u.business_name || ''
    profileForm.contact = u.contact
    profileForm.email = u.email || ''
    profileForm.address = u.address || ''
  }
}, { immediate: true })

function startEditingProfile() {
  isEditingProfile.value = true
  if (!import.meta.client) return
  nextTick(() => {
    document.getElementById('account-details')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  })
}

async function handleSaveProfile() {
  if (!profileForm.name.trim() || profileForm.name.trim().length < 2) {
    showError('Nama minimal 2 karakter.')
    return
  }
  if (!profileForm.contact.trim() || !/^\+?[0-9 ()-]{6,30}$/.test(profileForm.contact.trim())) {
    showError('Nomor kontak tidak valid.')
    return
  }
  if (currentUser.value?.role === 'pengecer' && profileForm.address.trim() && profileForm.address.trim().length < 5) {
    showError('Alamat pengantaran minimal 5 karakter.')
    return
  }

  isSavingProfile.value = true
  try {
    await updateProfile({
      name: profileForm.name,
      business_name: profileForm.business_name,
      contact: profileForm.contact,
      email: profileForm.email,
      ...(currentUser.value?.role === 'pengecer' && profileForm.address.trim()
        ? { address: profileForm.address.trim() }
        : {})
    })
    isEditingProfile.value = false
    showSuccess('Data profil berhasil diperbarui!', 'Profil Disimpan')
  } catch (err: any) {
    showError(err.message || 'Gagal memperbarui profil.')
  } finally {
    isSavingProfile.value = false
  }
}

// State Ubah Sandi
const currentPass = ref('')
const newPass = ref('')
const confirmPass = ref('')
const isChangingPass = ref(false)
const passError = ref('')

const passwordStrength = computed(() => {
  if (!newPass.value) return { score: 0, label: '', tone: 'neutral' }

  let score = 0
  if (newPass.value.length >= 10) score += 1
  if (/[a-z]/.test(newPass.value) && /[A-Z]/.test(newPass.value)) score += 1
  if (/\d/.test(newPass.value)) score += 1
  if (/[^A-Za-z0-9]/.test(newPass.value)) score += 1

  const meta = [
    { label: 'Sangat lemah', tone: 'danger' },
    { label: 'Lemah', tone: 'danger' },
    { label: 'Cukup', tone: 'warning' },
    { label: 'Kuat', tone: 'success' },
    { label: 'Sangat kuat', tone: 'success' }
  ][score]!

  return { score, ...meta }
})

async function handleChangePassword() {
  passError.value = ''

  if (!currentPass.value) {
    passError.value = 'Kata sandi saat ini wajib diisi.'
    return
  }
  if (!newPass.value || newPass.value.length < 10) {
    passError.value = 'Kata sandi baru minimal 10 karakter.'
    return
  }
  if (newPass.value === currentPass.value) {
    passError.value = 'Kata sandi baru tidak boleh sama dengan kata sandi saat ini.'
    return
  }
  if (newPass.value !== confirmPass.value) {
    passError.value = 'Konfirmasi kata sandi baru tidak cocok.'
    return
  }

  isChangingPass.value = true
  try {
    await new Promise(resolve => setTimeout(resolve, 600))
    await changePassword(currentPass.value, newPass.value)
    currentPass.value = ''
    newPass.value = ''
    confirmPass.value = ''
    showSuccess('Kata sandi berhasil diperbarui!', 'Sandi Diubah')
  } catch (err: any) {
    passError.value = err.message || 'Gagal mengubah kata sandi.'
    showError(passError.value, 'Ubah Sandi Gagal')
  } finally {
    isChangingPass.value = false
  }
}

// State Logout Modal
const isLogoutModalOpen = ref(false)

function handleLogout() {
  logout()
  isLogoutModalOpen.value = false
  showSuccess('Sesi akun berhasil diakhiri.', 'Sampai Jumpa')
  navigateTo('/')
}
</script>

<template>
  <NuxtLayout :name="currentLayout">
    <div v-if="currentUser" class="profile-page">
      <!-- Page heading & actions -->
      <header class="profile-toolbar">
        <div class="profile-toolbar-copy">
          <span class="profile-eyebrow">{{ roleMeta.accountLabel }}</span>
          <h1 class="profile-title">Profil &amp; Keamanan</h1>
          <p class="profile-description">{{ roleMeta.description }}</p>
        </div>

        <div class="profile-toolbar-actions">
          <NuxtLink v-if="backLink" :to="backLink.to" class="profile-back-link">
            <AppIcon name="arrow-left" size="15" />
            <span>{{ backLink.label }}</span>
          </NuxtLink>

          <BaseButton variant="primary" size="sm" @click="startEditingProfile">
            <AppIcon name="edit" size="15" />
            Edit Profil
          </BaseButton>

          <button type="button" class="profile-logout-btn" @click="isLogoutModalOpen = true">
            <AppIcon name="logout" size="15" />
            <span>Keluar</span>
          </button>
        </div>
      </header>

      <!-- Identity banner -->
      <section class="profile-hero" :aria-label="`Ringkasan akun ${currentUser.name}`">
        <div class="hero-main">
          <div class="hero-avatar" aria-hidden="true">{{ currentUser.name.charAt(0).toUpperCase() }}</div>

          <div class="hero-identity">
            <span class="hero-eyebrow">{{ roleMeta.heroLabel }}</span>
            <h2 class="hero-name">{{ currentUser.name }}</h2>
            <p class="hero-subtitle">{{ currentUser.business_name || roleMeta.subtitleFallback }}</p>

            <div class="hero-chips">
              <span class="hero-chip">
                <AppIcon :name="roleMeta.icon" size="14" />
                {{ roleMeta.chipLabel }}
              </span>
              <span class="hero-chip" :class="`hero-chip--${accountStatus.tone}`">
                <span class="hero-dot" aria-hidden="true" />
                {{ accountStatus.label }}
              </span>
            </div>
          </div>
        </div>

        <div class="hero-facts">
          <div class="hero-fact">
            <span class="hero-fact-icon"><AppIcon name="user" size="16" /></span>
            <div>
              <span>Username</span>
              <strong>{{ currentUser.username }}</strong>
            </div>
          </div>
          <div class="hero-fact">
            <span class="hero-fact-icon"><AppIcon name="phone" size="16" /></span>
            <div>
              <span>Nomor Kontak</span>
              <strong>{{ currentUser.contact }}</strong>
            </div>
          </div>
          <div class="hero-fact">
            <span class="hero-fact-icon"><AppIcon name="clock" size="16" /></span>
            <div>
              <span>Terdaftar Sejak</span>
              <strong>{{ formatDate(currentUser.created_at) }}</strong>
            </div>
          </div>
        </div>

        <span class="hero-watermark" aria-hidden="true">
          <AppIcon :name="roleMeta.icon" size="190" />
        </span>
      </section>

      <!-- Role shortcut panel -->
      <section class="quick-section">
        <div class="section-heading">
          <div>
            <h2>{{ quickSectionMeta.title }}</h2>
            <p>{{ quickSectionMeta.subtitle }}</p>
          </div>
          <NuxtLink :to="quickSectionMeta.linkTo" class="section-link">
            {{ quickSectionMeta.linkLabel }}
            <AppIcon name="arrow-right" size="14" />
          </NuxtLink>
        </div>

        <div class="quick-grid" :class="isRetailer ? 'quick-grid--stats' : 'quick-grid--links'">
          <template v-if="isRetailer">
            <NuxtLink
              v-for="item in retailerActivityItems"
              :key="item.label"
              :to="item.to"
              class="quick-card quick-card--stat"
            >
              <div class="quick-card-top">
                <span class="quick-icon"><AppIcon :name="item.icon" size="19" /></span>
                <AppIcon name="chevron-right" size="15" class="quick-chevron" />
              </div>
              <strong class="quick-count">{{ item.count }}</strong>
              <span class="quick-label">{{ item.label }}</span>
            </NuxtLink>
          </template>

          <template v-else>
            <NuxtLink
              v-for="item in (isStaff ? staffQuickLinks : adminQuickLinks)"
              :key="item.label"
              :to="item.to"
              class="quick-card"
            >
              <div class="quick-card-top">
                <span class="quick-icon"><AppIcon :name="item.icon" size="19" /></span>
                <AppIcon name="chevron-right" size="15" class="quick-chevron" />
              </div>
              <strong class="quick-title">{{ item.label }}</strong>
              <span class="quick-description">{{ item.description }}</span>
            </NuxtLink>
          </template>
        </div>
      </section>

      <!-- Account details & security -->
      <div class="profile-content">
        <section id="account-details" class="profile-card">
          <header class="profile-card-head">
            <span class="card-icon"><AppIcon name="user" size="18" /></span>
            <div class="card-heading">
              <h2>Data Identitas Akun</h2>
              <p>Informasi akun yang terdaftar pada sistem pangkalan.</p>
            </div>
            <BaseButton
              v-if="!isEditingProfile"
              variant="ghost"
              size="sm"
              class="card-edit-btn"
              @click="isEditingProfile = true"
            >
              <AppIcon name="edit" size="15" />
              Edit
            </BaseButton>
          </header>

          <!-- Read mode -->
          <div v-if="!isEditingProfile" class="profile-card-body">
            <div class="info-grid">
              <div class="info-field">
                <span class="info-label"><AppIcon name="user" size="14" /> Nama Lengkap</span>
                <span class="info-value">{{ currentUser.name }}</span>
              </div>

              <div v-if="isRetailer" class="info-field">
                <span class="info-label"><AppIcon name="store" size="14" /> Nama Usaha / Warung</span>
                <span class="info-value">{{ currentUser.business_name || 'Belum diisi' }}</span>
              </div>

              <div class="info-field">
                <span class="info-label"><AppIcon name="shield" size="14" /> Username</span>
                <span class="info-value info-value--mono">{{ currentUser.username }}</span>
              </div>

              <div class="info-field">
                <span class="info-label"><AppIcon name="phone" size="14" /> Nomor Kontak</span>
                <span class="info-value">{{ currentUser.contact }}</span>
              </div>

              <div class="info-field">
                <span class="info-label"><AppIcon name="mail" size="14" /> Email</span>
                <span class="info-value">{{ currentUser.email || 'Belum diisi' }}</span>
              </div>

              <div v-if="isRetailer" class="info-field info-field--full">
                <span class="info-label"><AppIcon name="store" size="14" /> Alamat Pengantaran</span>
                <span class="info-value info-value--address">{{ currentUser.address || 'Belum diisi' }}</span>
              </div>
            </div>

            <div class="info-note">
              <AppIcon name="info" size="15" />
              <span>
                {{ isRetailer
                  ? 'Alamat pengantaran akan otomatis digunakan saat checkout dengan metode diantar.'
                  : 'Data identitas digunakan untuk keperluan operasional dan verifikasi akun.' }}
              </span>
            </div>
          </div>

          <!-- Edit mode -->
          <form v-else class="profile-card-body edit-form" @submit.prevent="handleSaveProfile">
            <div class="edit-notice">
              <AppIcon name="info" size="16" />
              <span>Perbarui data identitas Anda. Perubahan akan langsung tersimpan setelah menekan <strong>Simpan</strong>.</span>
            </div>

            <div class="edit-grid">
              <BaseInput
                v-model="profileForm.name"
                label="Nama Lengkap"
                required
              />
              <BaseInput
                v-if="isRetailer"
                v-model="profileForm.business_name"
                label="Nama Usaha / Warung"
              />
              <BaseInput
                v-model="profileForm.contact"
                label="Nomor Kontak"
                required
              />
              <BaseInput
                v-model="profileForm.email"
                type="email"
                label="Email"
              />
              <BaseTextarea
                v-if="isRetailer"
                v-model="profileForm.address"
                label="Alamat Pengantaran Default"
                :rows="3"
                placeholder="Contoh: Jl. Merdeka No. 10, RT 02/RW 03, Kel. Sukamaju"
                helper-text="Alamat ini otomatis terisi pada checkout dengan metode diantar. Minimal 5 karakter."
                class="edit-field--full"
              />
            </div>

            <div class="edit-actions">
              <BaseButton variant="secondary" size="sm" type="button" @click="isEditingProfile = false">
                Batal
              </BaseButton>
              <BaseButton variant="primary" size="sm" type="submit" :loading="isSavingProfile">
                <AppIcon name="check" size="15" />
                Simpan Perubahan
              </BaseButton>
            </div>
          </form>
        </section>

        <section id="account-security" class="profile-card">
          <header class="profile-card-head">
            <span class="card-icon card-icon--security"><AppIcon name="lock" size="18" /></span>
            <div class="card-heading">
              <h2>Keamanan Akun</h2>
              <p>Perbarui kata sandi secara berkala untuk menjaga keamanan akses.</p>
            </div>
          </header>

          <div class="profile-card-body">
            <div v-if="passError" class="pass-error-banner" role="alert">
              <AppIcon name="alert-triangle" size="17" />
              <span>{{ passError }}</span>
            </div>

            <form class="security-form" @submit.prevent="handleChangePassword">
              <BaseInput
                v-model="currentPass"
                type="password"
                label="Kata Sandi Saat Ini"
                placeholder="Masukkan kata sandi saat ini..."
                required
              />

              <div class="security-grid">
                <div class="security-field">
                  <BaseInput
                    v-model="newPass"
                    type="password"
                    label="Kata Sandi Baru"
                    placeholder="Minimal 10 karakter..."
                    helper-text="Gunakan kombinasi huruf besar, kecil, angka, dan simbol."
                    required
                  />
                  <div v-if="newPass" class="pass-strength" :class="`pass-strength--${passwordStrength.tone}`">
                    <div class="pass-strength-head">
                      <span>Kekuatan kata sandi</span>
                      <strong aria-live="polite">{{ passwordStrength.label }}</strong>
                    </div>
                    <div class="pass-strength-bars" aria-hidden="true">
                      <span v-for="n in 4" :key="n" :class="{ 'is-filled': n <= passwordStrength.score }" />
                    </div>
                  </div>
                </div>

                <BaseInput
                  v-model="confirmPass"
                  type="password"
                  label="Konfirmasi Kata Sandi Baru"
                  placeholder="Ulangi kata sandi baru..."
                  required
                />
              </div>

              <div class="security-actions">
                <div class="security-tip">
                  <AppIcon name="shield" size="17" />
                  <span>Jangan bagikan kata sandi kepada siapa pun, termasuk petugas pangkalan.</span>
                </div>
                <BaseButton type="submit" variant="primary" :loading="isChangingPass">
                  <AppIcon name="lock" size="15" />
                  Perbarui Kata Sandi
                </BaseButton>
              </div>
            </form>
          </div>
        </section>
      </div>

      <!-- Logout Confirmation Modal -->
      <BaseModal
        :is-open="isLogoutModalOpen"
        title="Konfirmasi Keluar Sesi"
        max-width="440px"
        @close="isLogoutModalOpen = false"
      >
        <p class="text-sm text-muted">
          Apakah Anda yakin ingin keluar dari sesi akun <strong>{{ currentUser.name }}</strong>?
        </p>

        <template #footer>
          <BaseButton variant="secondary" @click="isLogoutModalOpen = false">Batal</BaseButton>
          <BaseButton variant="danger" @click="handleLogout">Ya, Keluar</BaseButton>
        </template>
      </BaseModal>
    </div>

    <!-- Empty fallback jika sesi kosong -->
    <div v-else class="container py-8">
      <EmptyState
        title="Sesi Tidak Ditemukan"
        description="Silakan masuk terlebih dahulu untuk mengakses profil Anda."
        action-label="Ke Halaman Masuk"
        @action="navigateTo('/login')"
      />
    </div>
  </NuxtLayout>
</template>

<style scoped>
.profile-page {
  display: flex;
  flex-direction: column;
  gap: var(--space-5);
  padding-bottom: var(--space-6);
}

/* ==========================================================================
   Page toolbar
   ========================================================================== */
.profile-toolbar {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: var(--space-4);
}

.profile-toolbar-copy {
  min-width: 0;
}

.profile-eyebrow {
  display: inline-block;
  margin-bottom: 5px;
  color: var(--color-primary-700);
  font-size: 10.5px;
  font-weight: 800;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}

.profile-title {
  color: var(--color-text);
  font-size: clamp(24px, 3vw, 30px);
  font-weight: 800;
  line-height: 1.15;
  letter-spacing: -0.025em;
}

.profile-description {
  max-width: 660px;
  margin-top: 6px;
  color: var(--color-text-muted);
  font-size: var(--font-size-sm);
  line-height: 1.6;
}

.profile-toolbar-actions {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: var(--space-2);
}

.profile-back-link {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 8px 10px;
  border-radius: var(--radius-md);
  color: var(--color-text-muted);
  font-size: var(--font-size-sm);
  font-weight: 600;
  text-decoration: none;
  transition: background-color var(--transition-fast), color var(--transition-fast);
}

.profile-back-link:hover {
  background-color: var(--color-surface-subtle);
  color: var(--color-text);
}

.profile-logout-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  height: 36px;
  padding: 0 12px;
  border: 1px solid var(--color-danger-border);
  border-radius: var(--radius-md);
  background-color: var(--color-surface);
  color: var(--color-danger);
  font-size: var(--font-size-sm);
  font-weight: 600;
  transition: all var(--transition-fast);
}

.profile-logout-btn:hover {
  background-color: var(--color-danger-bg);
  border-color: #FCA5A5;
}

.profile-logout-btn:focus-visible {
  outline: 2px solid var(--color-danger);
  outline-offset: 2px;
}

/* ==========================================================================
   Identity banner
   ========================================================================== */
.profile-hero {
  position: relative;
  isolation: isolate;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-6);
  overflow: hidden;
  padding: 26px 28px;
  border-radius: 18px;
  background: linear-gradient(120deg, #064E3B 0%, #047857 58%, #059669 100%);
  box-shadow: 0 20px 45px -30px rgba(4, 120, 87, 0.7);
  color: #FFFFFF;
}

.profile-hero::before {
  position: absolute;
  right: -70px;
  bottom: -150px;
  z-index: -1;
  width: 360px;
  height: 360px;
  border-radius: 50%;
  background: radial-gradient(circle, rgba(255, 255, 255, 0.18), transparent 68%);
  content: '';
}

.profile-hero::after {
  position: absolute;
  inset: 0;
  z-index: -1;
  background-image:
    linear-gradient(rgba(255, 255, 255, 0.055) 1px, transparent 1px),
    linear-gradient(90deg, rgba(255, 255, 255, 0.055) 1px, transparent 1px);
  background-size: 26px 26px;
  content: '';
  mask-image: linear-gradient(90deg, transparent 10%, #000000 90%);
  -webkit-mask-image: linear-gradient(90deg, transparent 10%, #000000 90%);
}

.hero-main {
  position: relative;
  z-index: 1;
  display: flex;
  align-items: center;
  gap: 20px;
  min-width: 0;
}

.hero-avatar {
  display: flex;
  width: 84px;
  height: 84px;
  flex: 0 0 84px;
  align-items: center;
  justify-content: center;
  border: 3px solid rgba(255, 255, 255, 0.55);
  border-radius: 50%;
  background: linear-gradient(145deg, #ECFDF5, #A7F3D0);
  box-shadow: 0 10px 24px -12px rgba(0, 0, 0, 0.45);
  color: #064E3B;
  font-size: 34px;
  font-weight: 800;
  letter-spacing: -0.04em;
}

.hero-identity {
  min-width: 0;
}

.hero-eyebrow {
  display: block;
  margin-bottom: 4px;
  color: #A7F3D0;
  font-size: 10.5px;
  font-weight: 800;
  letter-spacing: 0.12em;
  text-transform: uppercase;
}

.hero-name {
  overflow-wrap: anywhere;
  color: #FFFFFF;
  font-size: clamp(23px, 3vw, 28px);
  font-weight: 800;
  line-height: 1.15;
  letter-spacing: -0.025em;
}

.hero-subtitle {
  margin-top: 4px;
  color: rgba(255, 255, 255, 0.78);
  font-size: 13.5px;
  font-weight: 500;
}

.hero-chips {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-top: 12px;
}

.hero-chip {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 5px 10px;
  border: 1px solid rgba(255, 255, 255, 0.18);
  border-radius: var(--radius-full);
  background-color: rgba(255, 255, 255, 0.12);
  color: #FFFFFF;
  font-size: 10.5px;
  font-weight: 700;
  backdrop-filter: blur(6px);
  -webkit-backdrop-filter: blur(6px);
}

.hero-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background-color: #D4D4D8;
  box-shadow: 0 0 0 3px rgba(255, 255, 255, 0.12);
}

.hero-chip--success .hero-dot { background-color: #6EE7B7; }
.hero-chip--warning .hero-dot { background-color: #FCD34D; }
.hero-chip--danger .hero-dot { background-color: #FCA5A5; }
.hero-chip--neutral .hero-dot { background-color: #D4D4D8; }

.hero-facts {
  position: relative;
  z-index: 1;
  display: grid;
  gap: 10px;
  min-width: 252px;
  padding: 13px 15px;
  border: 1px solid rgba(255, 255, 255, 0.16);
  border-radius: 14px;
  background-color: rgba(255, 255, 255, 0.1);
  backdrop-filter: blur(8px);
  -webkit-backdrop-filter: blur(8px);
}

.hero-fact {
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
}

.hero-fact-icon {
  display: flex;
  width: 30px;
  height: 30px;
  flex: 0 0 30px;
  align-items: center;
  justify-content: center;
  border-radius: 9px;
  background-color: rgba(255, 255, 255, 0.14);
  color: #D1FAE5;
}

.hero-fact div {
  display: flex;
  min-width: 0;
  flex-direction: column;
}

.hero-fact span:not(.hero-fact-icon) {
  color: rgba(255, 255, 255, 0.55);
  font-size: 9.5px;
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}

.hero-fact strong {
  overflow: hidden;
  max-width: 200px;
  color: #FFFFFF;
  font-size: 12.5px;
  font-weight: 600;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.hero-watermark {
  position: absolute;
  top: 50%;
  right: 24%;
  z-index: 0;
  color: rgba(255, 255, 255, 0.06);
  pointer-events: none;
  transform: translateY(-50%) rotate(-8deg);
}

/* ==========================================================================
   Quick shortcuts
   ========================================================================== */
.quick-section {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.section-heading {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 10px;
}

.section-heading h2 {
  color: var(--color-text);
  font-size: var(--font-size-md);
  font-weight: 800;
  line-height: 1.3;
  letter-spacing: -0.01em;
}

.section-heading p {
  margin-top: 2px;
  color: var(--color-text-muted);
  font-size: 12.5px;
  line-height: 1.45;
}

.section-link {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  color: var(--color-primary-700);
  font-size: 12.5px;
  font-weight: 700;
  text-decoration: none;
  transition: color var(--transition-fast), gap var(--transition-fast);
}

.section-link:hover {
  gap: 7px;
  color: var(--color-primary-600);
}

.quick-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
}

.quick-grid--links {
  grid-template-columns: repeat(2, minmax(0, 1fr));
}

.quick-card {
  display: flex;
  min-height: 112px;
  flex-direction: column;
  padding: 14px;
  border: 1px solid var(--color-border);
  border-radius: 13px;
  background-color: var(--color-surface);
  box-shadow: var(--shadow-xs);
  color: var(--color-text);
  text-decoration: none;
  transition: transform var(--transition-fast), border-color var(--transition-fast), box-shadow var(--transition-fast);
}

.quick-card:hover {
  border-color: var(--color-primary-200);
  box-shadow: var(--shadow-md);
  color: var(--color-text);
  transform: translateY(-2px);
}

.quick-card:focus-visible {
  outline: 2px solid var(--color-primary-600);
  outline-offset: 2px;
}

.quick-card-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: auto;
}

.quick-icon {
  display: flex;
  width: 36px;
  height: 36px;
  align-items: center;
  justify-content: center;
  border-radius: 11px;
  background-color: var(--color-primary-50);
  color: var(--color-primary-700);
}

.quick-chevron {
  color: var(--color-text-subtle);
  transition: color var(--transition-fast), transform var(--transition-fast);
}

.quick-card:hover .quick-chevron {
  color: var(--color-primary-700);
  transform: translateX(2px);
}

.quick-count {
  margin-top: 12px;
  color: var(--color-text);
  font-size: 24px;
  font-variant-numeric: tabular-nums;
  font-weight: 800;
  line-height: 1;
  letter-spacing: -0.03em;
}

.quick-label {
  margin-top: 4px;
  color: var(--color-text-muted);
  font-size: 11.5px;
  font-weight: 600;
}

.quick-title {
  margin-top: 12px;
  color: var(--color-text);
  font-size: 13.5px;
  font-weight: 700;
  line-height: 1.3;
}

.quick-description {
  margin-top: 4px;
  color: var(--color-text-subtle);
  font-size: 11.5px;
  line-height: 1.4;
}

/* ==========================================================================
   Account detail & security cards
   ========================================================================== */
.profile-content {
  display: grid;
  grid-template-columns: 1fr;
  align-items: start;
  gap: var(--space-4);
}

.profile-card {
  overflow: hidden;
  border: 1px solid var(--color-border);
  border-radius: 16px;
  background-color: var(--color-surface);
  box-shadow: var(--shadow-xs);
  scroll-margin-top: 20px;
}

.profile-card-head {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  padding: 18px 20px;
  border-bottom: 1px solid var(--color-border);
  background: linear-gradient(180deg, #FFFFFF, #FCFCFD);
}

.card-icon {
  display: flex;
  width: 40px;
  height: 40px;
  flex: 0 0 40px;
  align-items: center;
  justify-content: center;
  border-radius: 12px;
  background-color: var(--color-primary-50);
  color: var(--color-primary-700);
}

.card-icon--security {
  background-color: var(--color-info-bg);
  color: var(--color-info);
}

.card-heading {
  min-width: 0;
  flex: 1 1 auto;
}

.card-heading h2 {
  color: var(--color-text);
  font-size: var(--font-size-md);
  font-weight: 800;
  line-height: 1.3;
  letter-spacing: -0.01em;
}

.card-heading p {
  margin-top: 3px;
  color: var(--color-text-muted);
  font-size: 12px;
  line-height: 1.45;
}

.card-edit-btn {
  flex-shrink: 0;
}

.profile-card-body {
  padding: 20px;
}

/* Read mode */
.info-grid {
  display: grid;
  grid-template-columns: 1fr;
  gap: 14px;
}

.info-field {
  display: flex;
  min-width: 0;
  flex-direction: column;
  gap: 4px;
  padding-bottom: 12px;
  border-bottom: 1px solid var(--color-border);
}

.info-label {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  color: var(--color-text-subtle);
  font-size: 10px;
  font-weight: 700;
  letter-spacing: 0.06em;
  text-transform: uppercase;
}

.info-value {
  overflow-wrap: anywhere;
  color: var(--color-text);
  font-size: 13.5px;
  font-weight: 600;
  line-height: 1.45;
}

.info-value--mono {
  font-family: var(--font-mono);
  font-size: 12.5px;
}

.info-value--address {
  color: var(--color-text-muted);
  font-weight: 500;
}

.info-note {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  margin-top: 16px;
  padding: 10px 12px;
  border: 1px solid var(--color-primary-100);
  border-radius: var(--radius-md);
  background-color: var(--color-primary-50);
  color: var(--color-primary-800);
  font-size: 11.5px;
  line-height: 1.5;
}

/* Edit mode */
.edit-form {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.edit-notice {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  padding: 10px 12px;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  background-color: var(--color-surface-subtle);
  color: var(--color-text-muted);
  font-size: 11.5px;
  line-height: 1.5;
}

.edit-notice strong {
  color: var(--color-text);
}

.edit-grid {
  display: grid;
  grid-template-columns: 1fr;
  gap: 0 16px;
}

.edit-grid :deep(.form-group) {
  margin-bottom: 14px;
}

.edit-actions {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  flex-wrap: wrap;
  gap: var(--space-2);
  padding-top: 16px;
  border-top: 1px solid var(--color-border);
}

/* Security */
.pass-error-banner {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  margin-bottom: 16px;
  padding: 11px 13px;
  border: 1px solid var(--color-danger-border);
  border-radius: var(--radius-md);
  background-color: var(--color-danger-bg);
  color: #991B1B;
  font-size: 12.5px;
  font-weight: 500;
  line-height: 1.5;
}

.security-form {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.security-form :deep(.form-group) {
  margin-bottom: 0;
}

.security-grid {
  display: grid;
  grid-template-columns: 1fr;
  gap: 14px;
}

.security-field {
  display: flex;
  flex-direction: column;
}

.pass-strength {
  margin-top: 8px;
  padding: 10px 12px;
  border: 1px solid var(--color-border);
  border-radius: 9px;
  background-color: var(--color-surface-subtle);
  color: var(--color-text-muted);
}

.pass-strength-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  font-size: 10.5px;
  line-height: 1.3;
}

.pass-strength-head strong {
  font-weight: 800;
}

.pass-strength-bars {
  display: flex;
  gap: 4px;
  margin-top: 7px;
}

.pass-strength-bars span {
  height: 4px;
  flex: 1 1 0;
  border-radius: var(--radius-full);
  background-color: var(--color-border);
  transition: background-color var(--transition-fast);
}

.pass-strength--danger { color: var(--color-danger); }
.pass-strength--warning { color: var(--color-warning); }
.pass-strength--success { color: var(--color-success); }

.pass-strength--danger .pass-strength-bars span.is-filled { background-color: var(--color-danger); }
.pass-strength--warning .pass-strength-bars span.is-filled { background-color: var(--color-warning); }
.pass-strength--success .pass-strength-bars span.is-filled { background-color: var(--color-success); }

.security-actions {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 14px;
  padding-top: 14px;
  border-top: 1px solid var(--color-border);
}

.security-tip {
  display: flex;
  align-items: flex-start;
  gap: 7px;
  max-width: 370px;
  color: var(--color-text-muted);
  font-size: 11.5px;
  line-height: 1.45;
}

.security-tip :deep(.app-icon) {
  margin-top: 1px;
  color: var(--color-primary-600);
}

/* ==========================================================================
   Responsive
   ========================================================================== */
@media (min-width: 640px) {
  .quick-grid--stats {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }

  .quick-grid--links {
    grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  }
}

@media (min-width: 1024px) {
  .quick-grid--stats {
    grid-template-columns: repeat(5, minmax(0, 1fr));
  }

  .profile-content {
    grid-template-columns: minmax(0, 1fr) minmax(0, 1.1fr);
    gap: 18px;
  }
}

@media (min-width: 1280px) {
  .info-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 16px 18px;
  }

  .info-field--full {
    grid-column: 1 / -1;
  }

  .edit-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .edit-field--full {
    grid-column: 1 / -1;
  }

  .security-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 900px) {
  .profile-hero {
    flex-direction: column;
    align-items: stretch;
  }

  .hero-facts {
    width: 100%;
    min-width: 0;
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .hero-watermark {
    right: 8%;
  }
}

@media (max-width: 767px) {
  .profile-page {
    padding-top: 14px;
    gap: 18px;
  }

  .profile-toolbar {
    align-items: flex-start;
  }

  .profile-toolbar-actions {
    width: 100%;
  }
}

@media (max-width: 640px) {
  .quick-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .quick-card {
    min-height: 104px;
    padding: 12px;
  }

  .hero-facts {
    grid-template-columns: 1fr;
  }

  .profile-card-head {
    flex-wrap: wrap;
    padding: 16px;
  }

  .profile-card-body {
    padding: 16px;
  }

  .card-edit-btn {
    margin-left: 52px;
  }

  .security-actions {
    align-items: stretch;
    flex-direction: column;
  }

  .security-actions :deep(.btn) {
    width: 100%;
  }
}

@media (max-width: 560px) {
  .profile-hero {
    gap: 18px;
    padding: 20px;
    border-radius: 16px;
  }

  .hero-main {
    align-items: flex-start;
    gap: 14px;
  }

  .hero-avatar {
    width: 64px;
    height: 64px;
    flex-basis: 64px;
    font-size: 26px;
  }

  .hero-fact strong {
    max-width: none;
  }

  .hero-watermark {
    display: none;
  }
}

@media (max-width: 440px) {
  .profile-toolbar-actions {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 8px;
  }

  .profile-back-link {
    grid-column: 1 / -1;
    padding-left: 0;
  }

  .profile-toolbar-actions :deep(.btn) {
    width: 100%;
  }

  .profile-logout-btn {
    width: 100%;
  }

  .card-edit-btn {
    margin-left: 0;
    width: 100%;
    justify-content: flex-end;
  }
}
</style>
