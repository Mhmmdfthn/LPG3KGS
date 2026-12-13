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

const retailerMenuItems = [
  { label: 'Katalog LPG', icon: 'layout-grid', to: '/retailer/catalog' },
  { label: 'Pesanan Saya', icon: 'package', to: '/retailer/orders' },
  { label: 'Transaksi', icon: 'receipt', to: '/retailer/transactions' },
  { label: 'Tagihan Bon', icon: 'wallet', to: '/retailer/receivables' },
  { label: 'Komplain', icon: 'chat', to: '/retailer/complaints' },
  { label: 'Data Akun', icon: 'user', to: '#account-details' },
  { label: 'Keamanan', icon: 'lock', to: '#account-security' }
]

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
      <section v-if="currentUser.role === 'pengecer'" class="retailer-profile-home">
        <div class="retailer-profile-hero">
          <div class="retailer-profile-avatar">{{ currentUser.name.charAt(0).toUpperCase() }}</div>
          <div class="retailer-profile-heading">
            <h1>{{ currentUser.name }}</h1>
            <p>{{ currentUser.business_name || 'Mitra Pengecer' }}</p>
          </div>
          <div class="retailer-profile-actions">
            <NuxtLink to="#account-details" class="profile-round-action" aria-label="Pengaturan akun">
              <AppIcon name="settings" size="21" />
            </NuxtLink>
            <button
              type="button"
              class="profile-round-action"
              aria-label="Keluar akun"
              @click="isLogoutModalOpen = true"
            >
              <AppIcon name="logout" size="19" />
            </button>
          </div>
        </div>

        <section class="profile-menu-section">
          <div class="profile-menu-heading">
            <h2>Transaksi</h2>
            <NuxtLink to="/retailer/orders" aria-label="Lihat semua pesanan">
              <AppIcon name="chevron-right" size="22" />
            </NuxtLink>
          </div>
          <div class="transaction-shortcuts">
            <NuxtLink
              v-for="item in retailerActivityItems"
              :key="item.label"
              :to="item.to"
              class="transaction-shortcut"
            >
              <span class="transaction-icon"><AppIcon :name="item.icon" size="25" /></span>
              <strong>{{ item.count }}</strong>
              <span>{{ item.label }}</span>
            </NuxtLink>
          </div>
        </section>

        <section class="profile-menu-section">
          <div class="profile-menu-heading">
            <h2>Menu lainnya</h2>
          </div>
          <div class="retailer-menu-grid">
            <NuxtLink
              v-for="item in retailerMenuItems"
              :key="item.label"
              :to="item.to"
              class="retailer-menu-item"
            >
              <span class="retailer-menu-icon"><AppIcon :name="item.icon" size="24" /></span>
              <span>{{ item.label }}</span>
            </NuxtLink>
          </div>
        </section>
      </section>

      <div
        :class="[
          'profile-top-bar',
          'mb-6',
          { 'profile-top-bar--retailer': currentUser.role === 'pengecer' }
        ]"
      >
        <div>
          <div class="mb-2">
            <span class="badge badge-emerald">Akun Pangkalan LPG</span>
          </div>
          <h1 class="page-heading">Profil Akun &amp; Keamanan</h1>
          <p class="page-subheading">Informasi identitas akun terdaftar dan pengelolaan keamanan akses sistem.</p>
        </div>

        <div class="top-actions">
          <NuxtLink v-if="currentUser.role === 'pengecer'" to="/retailer/catalog">
            <BaseButton variant="secondary" size="sm">
              <AppIcon name="arrow-left" size="14" /> Kembali ke Katalog
            </BaseButton>
          </NuxtLink>
          <BaseButton variant="danger" size="sm" @click="isLogoutModalOpen = true">
            <AppIcon name="logout" /> Keluar Akun
          </BaseButton>
        </div>
      </div>

      <h2 v-if="currentUser.role === 'pengecer'" class="account-settings-heading">Pengaturan akun</h2>

      <div class="grid grid-cols-1 lg-grid-cols-3 gap-6">
        <!-- Account Info Card -->
        <BaseCard
          id="account-details"
          title="Data Identitas Akun"
          subtitle="Informasi terdaftar pada sistem pangkalan"
          class="lg-span-1 account-settings-card"
        >
          <template #actions>
            <BaseButton
              v-if="!isEditingProfile"
              variant="ghost"
              size="sm"
              @click="isEditingProfile = true"
            >
              <AppIcon name="edit" /> Edit
            </BaseButton>
          </template>

          <div
            :class="[
              'profile-avatar-wrap',
              { 'profile-avatar-wrap--retailer': currentUser.role === 'pengecer' }
            ]"
          >
            <div class="large-avatar">{{ currentUser.name.charAt(0) }}</div>
            <div class="profile-main-meta">
              <h3>{{ currentUser.name }}</h3>
              <p class="text-muted">{{ currentUser.business_name || 'Petugas Pangkalan' }}</p>
              <div class="mt-2 flex gap-2">
                <StatusBadge :status="currentUser.role" />
                <StatusBadge :status="currentUser.status" />
              </div>
            </div>
          </div>

          <!-- Mode Tampilan Profil -->
          <div v-if="!isEditingProfile" class="info-meta-list">
            <div class="meta-item">
              <span class="meta-label">Username:</span>
              <span class="meta-value font-mono font-semibold">{{ currentUser.username }}</span>
            </div>
            <div class="meta-item">
              <span class="meta-label">Nomor Kontak:</span>
              <span class="meta-value">{{ currentUser.contact }}</span>
            </div>
            <div class="meta-item">
              <span class="meta-label">Email:</span>
              <span class="meta-value">{{ currentUser.email || '-' }}</span>
            </div>
            <div v-if="currentUser.role === 'pengecer'" class="meta-item meta-item-address">
              <span class="meta-label">Alamat Pengantaran:</span>
              <span class="meta-value">{{ currentUser.address || 'Belum diisi' }}</span>
            </div>
            <div class="meta-item">
              <span class="meta-label">Terdaftar Sejak:</span>
              <span class="meta-value">{{ formatDate(currentUser.created_at) }}</span>
            </div>
          </div>

          <!-- Mode Edit Profil -->
          <form v-else class="edit-profile-form" @submit.prevent="handleSaveProfile">
            <BaseInput
              v-model="profileForm.name"
              label="Nama Lengkap"
              required
            />
            <BaseInput
              v-if="currentUser.role === 'pengecer'"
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
              v-if="currentUser.role === 'pengecer'"
              v-model="profileForm.address"
              label="Alamat Pengantaran Default"
              :rows="2"
              placeholder="Contoh: Jl. Merdeka No. 10, RT 02/RW 03, Kel. Sukamaju"
              helper-text="Alamat ini otomatis terisi pada checkout dengan metode diantar. Minimal 5 karakter."
            />

            <div class="flex gap-2 justify-end mt-4">
              <BaseButton variant="secondary" size="sm" type="button" @click="isEditingProfile = false">
                Batal
              </BaseButton>
              <BaseButton variant="primary" size="sm" type="submit" :loading="isSavingProfile">
                Simpan
              </BaseButton>
            </div>
          </form>
        </BaseCard>

        <!-- Change Password Form -->
        <BaseCard
          id="account-security"
          title="Ubah Kata Sandi Akun"
          subtitle="Perbarui kata sandi untuk keamanan akses pangkalan"
          class="lg-span-2 account-settings-card"
        >
          <!-- Password Error Banner -->
          <div v-if="passError" class="pass-error-banner mb-4" role="alert">
            <span><AppIcon name="alert-triangle" /></span>
            <span>{{ passError }}</span>
          </div>

          <form @submit.prevent="handleChangePassword">
            <div class="grid grid-cols-1 gap-4">
              <BaseInput
                v-model="currentPass"
                type="password"
                label="Kata Sandi Saat Ini"
                placeholder="Masukkan kata sandi lama (demo: password-uji-123)..."
                required
              />

              <BaseInput
                v-model="newPass"
                type="password"
                label="Kata Sandi Baru"
                placeholder="Minimal 10 karakter..."
                helper-text="Kata sandi harus terdiri dari minimal 10 karakter kombinasi aman."
                required
              />

              <BaseInput
                v-model="confirmPass"
                type="password"
                label="Konfirmasi Kata Sandi Baru"
                placeholder="Ulangi kata sandi baru..."
                required
              />
            </div>

            <div class="mt-6 flex justify-end">
              <BaseButton
                type="submit"
                variant="primary"
                :loading="isChangingPass"
              >
                Perbarui Kata Sandi
              </BaseButton>
            </div>
          </form>
        </BaseCard>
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
.retailer-profile-home,
.account-settings-heading {
  display: none;
}

.profile-top-bar {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: var(--space-3);
}

.top-actions {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  flex-wrap: wrap;
}

.page-heading {
  font-size: var(--font-size-2xl);
  font-weight: 800;
  color: #09090B;
  letter-spacing: -0.02em;
}

.page-subheading {
  font-size: var(--font-size-sm);
  color: var(--color-text-muted);
}

.profile-avatar-wrap {
  display: flex;
  align-items: center;
  gap: var(--space-4);
  padding-bottom: var(--space-4);
  border-bottom: 1px solid var(--color-border);
  margin-bottom: var(--space-4);
}

.large-avatar {
  width: 56px;
  height: 56px;
  border-radius: 50%;
  background-color: #059669;
  box-shadow: 0 2px 6px rgba(5, 150, 105, 0.25);
  color: #ffffff;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 22px;
  font-weight: 700;
  flex-shrink: 0;
}

.profile-main-meta h3 {
  font-size: var(--font-size-md);
  font-weight: 700;
  color: var(--color-text);
  line-height: 1.2;
}

.info-meta-list {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
  font-size: var(--font-size-sm);
}

.meta-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding-bottom: var(--space-2);
  border-bottom: 1px dashed var(--color-border);
  flex-wrap: wrap;
  gap: var(--space-1);
}

.meta-label {
  color: var(--color-text-muted);
}

.meta-value {
  color: var(--color-text);
}

.meta-item-address {
  align-items: flex-start;
}

.meta-item-address .meta-value {
  max-width: 65%;
  text-align: right;
  line-height: 1.45;
  word-break: break-word;
}

.edit-profile-form {
  display: flex;
  flex-direction: column;
}

.pass-error-banner {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  padding: var(--space-3);
  background-color: var(--color-danger-bg);
  border: 1px solid var(--color-danger-border);
  border-radius: var(--radius-md);
  color: var(--color-danger);
  font-size: var(--font-size-sm);
}

.account-settings-card {
  scroll-margin-top: 20px;
}

@media (max-width: 767px) {
  .profile-top-bar--retailer {
    display: none;
  }

  .retailer-profile-home {
    display: flex;
    flex-direction: column;
    gap: 12px;
    margin-bottom: 18px;
  }

  .retailer-profile-hero {
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 18px 4px 12px;
  }

  .retailer-profile-avatar {
    display: flex;
    width: 64px;
    height: 64px;
    flex: 0 0 64px;
    align-items: center;
    justify-content: center;
    border: 3px solid #ffffff;
    border-radius: 50%;
    background: linear-gradient(145deg, #34d399, #047857);
    box-shadow: 0 2px 8px rgba(4, 120, 87, 0.2);
    color: #ffffff;
    font-size: 25px;
    font-weight: 800;
  }

  .retailer-profile-heading {
    min-width: 0;
    flex: 1;
  }

  .retailer-profile-heading h1 {
    overflow: hidden;
    color: var(--color-text);
    font-size: 19px;
    font-weight: 800;
    line-height: 1.25;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .retailer-profile-heading p {
    overflow: hidden;
    margin-top: 3px;
    color: var(--color-text-muted);
    font-size: 13px;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .retailer-profile-actions {
    display: flex;
    align-self: flex-start;
    gap: 7px;
  }

  .profile-round-action {
    display: inline-flex;
    width: 38px;
    height: 38px;
    align-items: center;
    justify-content: center;
    border: 1px solid var(--color-border);
    border-radius: 50%;
    background: rgba(255, 255, 255, 0.82);
    color: var(--color-text);
    text-decoration: none;
  }

  .profile-menu-section {
    overflow: hidden;
    padding: 16px 14px;
    border: 1px solid var(--color-border);
    border-radius: 18px;
    background: var(--color-surface);
    box-shadow: var(--shadow-xs);
  }

  .profile-menu-heading {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    margin-bottom: 14px;
  }

  .profile-menu-heading h2 {
    color: var(--color-text);
    font-size: 18px;
    font-weight: 800;
    line-height: 1.25;
  }

  .profile-menu-heading a {
    display: inline-flex;
    color: var(--color-text);
    text-decoration: none;
  }

  .transaction-shortcuts {
    display: grid;
    grid-template-columns: repeat(5, minmax(0, 1fr));
    gap: 2px;
  }

  .transaction-shortcut {
    display: flex;
    min-width: 0;
    flex-direction: column;
    align-items: center;
    gap: 4px;
    padding: 4px 1px;
    color: var(--color-text);
    font-size: 10px;
    line-height: 1.2;
    text-align: center;
    text-decoration: none;
  }

  .transaction-icon {
    display: flex;
    height: 30px;
    align-items: center;
    justify-content: center;
    color: var(--color-primary-700);
  }

  .transaction-shortcut strong {
    min-height: 12px;
    color: var(--color-text-muted);
    font-size: 10px;
    font-weight: 700;
  }

  .transaction-shortcut > span:last-child {
    font-size: 9px;
    white-space: nowrap;
  }

  .retailer-menu-grid {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    row-gap: 16px;
  }

  .retailer-menu-item {
    display: flex;
    min-width: 0;
    flex-direction: column;
    align-items: center;
    gap: 6px;
    padding: 2px;
    color: var(--color-text);
    font-size: 10px;
    line-height: 1.25;
    text-align: center;
    text-decoration: none;
  }

  .retailer-menu-icon {
    display: flex;
    width: 42px;
    height: 42px;
    align-items: center;
    justify-content: center;
    border-radius: 14px;
    background: var(--color-primary-50);
    color: var(--color-primary-700);
  }

  .account-settings-heading {
    display: block;
    margin: 20px 0 12px;
    color: var(--color-text);
    font-size: 18px;
    font-weight: 800;
  }

  .profile-avatar-wrap--retailer {
    display: none;
  }

  .profile-page > .grid {
    gap: 14px;
  }
}

@media (max-width: 360px) {
  .retailer-profile-hero {
    gap: 8px;
    padding-right: 2px;
    padding-left: 2px;
  }

  .retailer-profile-avatar {
    width: 56px;
    height: 56px;
    flex-basis: 56px;
    font-size: 22px;
  }

  .retailer-profile-heading h1 {
    font-size: 17px;
  }

  .retailer-profile-actions {
    gap: 5px;
  }

  .profile-round-action {
    width: 34px;
    height: 34px;
  }
}
</style>
