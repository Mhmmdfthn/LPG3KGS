<script setup lang="ts">
import { formatRupiah } from '~/composables/useFormatters'
import type { CatalogSizeFilter } from '~/composables/useRetailerPortal'

const route = useRoute()
const { currentUser, isAdmin, isStaff, isRetailer, refresh: refreshAuth, logout } = useAuth()
const { cartCount, cartTotal } = useOrders()
const { showSuccess } = useNotification()
const {
  searchQuery,
  sizeFilter,
  activeOrdersCount,
  openComplaintsCount,
  refreshPortalBadges,
  resetPortalBadges,
  applyHeaderCategory,
  submitHeaderSearch,
  resetAndGoCatalog,
} = useRetailerPortal()

const isDropdownOpen = ref(false)
const dropdownWrapperRef = ref<HTMLElement | null>(null)
let hoverCloseTimer: ReturnType<typeof setTimeout> | null = null
// Menandai dropdown yang terbuka karena hover, agar klik pertama pada tombol
// profil tidak langsung menutup menu yang baru saja terbuka saat kursor masuk.
let openedByHover = false

const quickCategories: Array<{ key: CatalogSizeFilter; label: string }> = [
  { key: 'ALL', label: 'Semua Varian' },
  { key: '3', label: 'LPG 3 kg (Melon)' },
  { key: '5.5', label: 'Bright Gas 5,5 kg' },
  { key: '12', label: 'Bright Gas 12 kg' },
  { key: 'aksesoris', label: 'Aksesoris' },
]

const roleLabel = computed(() => {
  if (isAdmin.value) return 'Admin / Pemilik'
  if (isStaff.value) return 'Karyawan'
  return 'Pengecer B2B'
})

const userInitial = computed(() =>
  currentUser.value?.name ? currentUser.value.name.trim().charAt(0).toUpperCase() : 'P'
)

const hasNotifications = computed(() =>
  isRetailer.value && (activeOrdersCount.value > 0 || openComplaintsCount.value > 0)
)

function clearHoverTimer() {
  if (hoverCloseTimer) {
    clearTimeout(hoverCloseTimer)
    hoverCloseTimer = null
  }
}

function openDropdownOnHover() {
  clearHoverTimer()
  if (!isDropdownOpen.value) openedByHover = true
  isDropdownOpen.value = true
}

function scheduleCloseOnLeave() {
  clearHoverTimer()
  hoverCloseTimer = setTimeout(() => {
    isDropdownOpen.value = false
    openedByHover = false
  }, 140)
}

function toggleDropdown() {
  clearHoverTimer()
  // Hover sudah membuka menu; klik pertama dianggap konfirmasi, bukan perintah tutup.
  if (isDropdownOpen.value && openedByHover) {
    openedByHover = false
    return
  }
  isDropdownOpen.value = !isDropdownOpen.value
  openedByHover = false
}

function closeDropdown() {
  clearHoverTimer()
  isDropdownOpen.value = false
  openedByHover = false
}

function handleDocumentClick(event: MouseEvent) {
  if (dropdownWrapperRef.value && !dropdownWrapperRef.value.contains(event.target as Node)) {
    closeDropdown()
  }
}

function handleKeydown(event: KeyboardEvent) {
  if (event.key === 'Escape') {
    closeDropdown()
  }
}

async function handleLogout() {
  closeDropdown()
  resetPortalBadges()
  await logout()
  showSuccess('Anda telah keluar dari akun.', 'Sesi Berakhir')
}

function clearSearch() {
  searchQuery.value = ''
}

watch(
  () => currentUser.value?.id,
  (nextId, prevId) => {
    if (!import.meta.client) return
    if (nextId && isRetailer.value) {
      refreshPortalBadges(!!prevId && prevId !== nextId).catch(() => {})
    } else {
      resetPortalBadges()
    }
  }
)

watch(() => route.fullPath, () => {
  closeDropdown()
})

onMounted(() => {
  if (import.meta.client) {
    window.addEventListener('click', handleDocumentClick)
    window.addEventListener('keydown', handleKeydown)
    if (!currentUser.value) {
      refreshAuth().then((user) => {
        if (user && user.role === 'pengecer') {
          refreshPortalBadges().catch(() => {})
        }
      }).catch(() => {})
    } else if (isRetailer.value) {
      refreshPortalBadges().catch(() => {})
    }
  }
})

onUnmounted(() => {
  clearHoverTimer()
  if (import.meta.client) {
    window.removeEventListener('click', handleDocumentClick)
    window.removeEventListener('keydown', handleKeydown)
  }
})
</script>

<template>
  <header class="retailer-sticky-header">
    <!-- 1. TOP UTILITY BAR (Info Operasional Kiri + Profile Dropdown Kanan) -->
    <div class="utility-bar">
      <div class="header-container utility-inner">
        <div class="utility-info" aria-label="Informasi operasional pangkalan">
          <span class="utility-item utility-primary">
            <span class="utility-dot" aria-hidden="true" />
            <span>
              <span class="hide-xxs">Jadwal </span>Pasokan<span class="hide-xxs"> Agen</span>: <strong>Rabu &amp; Sabtu</strong>
            </span>
          </span>
          <span class="utility-sep hide-xs" aria-hidden="true">|</span>
          <span class="utility-item hide-xs">Catatan Bon Digital Transparan</span>
          <span class="utility-sep hide-md" aria-hidden="true">|</span>
          <span class="utility-item hide-md">Harga Grosir Mitra Terdaftar</span>
        </div>

        <!-- Kanan: Tombol Profil Tunggal + Dropdown Ala Shopee -->
        <div
          v-if="currentUser"
          ref="dropdownWrapperRef"
          class="profile-dropdown-wrap"
          @mouseenter="openDropdownOnHover"
          @mouseleave="scheduleCloseOnLeave"
        >
          <button
            type="button"
            class="profile-trigger"
            :aria-expanded="isDropdownOpen"
            aria-haspopup="true"
            @click.stop="toggleDropdown"
          >
            <span class="profile-avatar" aria-hidden="true">
              {{ userInitial }}
              <span v-if="hasNotifications" class="notif-dot" />
            </span>
            <span class="profile-label">
              <span class="profile-name">{{ currentUser.name }}</span>
              <span v-if="currentUser.business_name" class="profile-biz hide-xs">
                &bull; {{ currentUser.business_name }}
              </span>
            </span>
            <span class="profile-chevron" :class="{ 'is-open': isDropdownOpen }" aria-hidden="true">
              <AppIcon name="chevron-down" size="13" />
            </span>
          </button>

          <Transition name="shopee-pop">
            <div
              v-if="isDropdownOpen"
              class="profile-dropdown-menu"
              role="menu"
              aria-label="Menu akun pengecer"
            >
              <div class="dropdown-user-card">
                <strong class="dropdown-user-name">{{ currentUser.name }}</strong>
                <span class="dropdown-user-sub">{{ currentUser.business_name || roleLabel }}</span>
              </div>

              <template v-if="isRetailer">
                <NuxtLink
                  to="/profile"
                  class="dropdown-menu-item"
                  exact-active-class="is-active"
                  role="menuitem"
                  @click="closeDropdown"
                >
                  <AppIcon name="user" size="15" class="item-icon" />
                  <span>Akun Saya</span>
                </NuxtLink>

                <NuxtLink
                  to="/retailer/orders"
                  class="dropdown-menu-item has-badge"
                  active-class="is-active"
                  role="menuitem"
                  @click="closeDropdown"
                >
                  <span class="item-left">
                    <AppIcon name="package" size="15" class="item-icon" />
                    <span>Pesanan Saya</span>
                  </span>
                  <span
                    class="menu-badge"
                    :class="activeOrdersCount > 0 ? 'badge-active' : 'badge-muted'"
                    :aria-label="`${activeOrdersCount} pesanan aktif`"
                  >
                    {{ activeOrdersCount }}
                  </span>
                </NuxtLink>

                <NuxtLink
                  to="/retailer/transactions"
                  class="dropdown-menu-item"
                  active-class="is-active"
                  role="menuitem"
                  @click="closeDropdown"
                >
                  <AppIcon name="receipt" size="15" class="item-icon" />
                  <span>Transaksi Saya</span>
                </NuxtLink>

                <NuxtLink
                  to="/retailer/receivables"
                  class="dropdown-menu-item"
                  active-class="is-active"
                  role="menuitem"
                  @click="closeDropdown"
                >
                  <AppIcon name="wallet" size="15" class="item-icon" />
                  <span>Bon Saya</span>
                </NuxtLink>

                <NuxtLink
                  to="/retailer/complaints"
                  class="dropdown-menu-item has-badge"
                  exact-active-class="is-active"
                  role="menuitem"
                  @click="closeDropdown"
                >
                  <span class="item-left">
                    <AppIcon name="chat" size="15" class="item-icon" />
                    <span>Komplain Saya</span>
                  </span>
                  <span v-if="openComplaintsCount > 0" class="menu-badge badge-warning">
                    {{ openComplaintsCount }}
                  </span>
                </NuxtLink>
              </template>

              <template v-else>
                <NuxtLink
                  :to="isAdmin ? '/admin' : '/staff'"
                  class="dropdown-menu-item"
                  role="menuitem"
                  @click="closeDropdown"
                >
                  <AppIcon name="bar-chart" size="15" class="item-icon" />
                  <span>Dashboard {{ isAdmin ? 'Admin' : 'Staf' }}</span>
                </NuxtLink>

                <NuxtLink
                  to="/profile"
                  class="dropdown-menu-item"
                  role="menuitem"
                  @click="closeDropdown"
                >
                  <AppIcon name="user" size="15" class="item-icon" />
                  <span>Akun Saya</span>
                </NuxtLink>
              </template>

              <div class="dropdown-divider" />

              <button
                type="button"
                class="dropdown-menu-item is-danger"
                role="menuitem"
                @click="handleLogout"
              >
                <AppIcon name="logout" size="15" class="item-icon" />
                <span>Log Out</span>
              </button>
            </div>
          </Transition>
        </div>

        <!-- Tamu (katalog publik sebelum login) -->
        <div v-else class="guest-auth-links">
          <NuxtLink to="/register" class="guest-link">Daftar Mitra</NuxtLink>
          <span class="utility-sep" aria-hidden="true">|</span>
          <NuxtLink to="/login" class="guest-link guest-login-link">Masuk</NuxtLink>
        </div>
      </div>
    </div>

    <!-- 2. MAIN HEADER BAR (Brand + Search Bar & Kategori Cepat + Keranjang) -->
    <div class="main-header-bar">
      <div class="header-container main-header-inner">
        <!-- Kiri: Identitas Pangkalan -->
        <button
          type="button"
          class="brand-button"
          aria-label="Pangkalan LPG Berkah Jaya — Kembali ke Katalog"
          @click="resetAndGoCatalog"
        >
          <div class="brand-logo-box">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              class="flame-svg"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="2.2"
              stroke-linecap="round"
              stroke-linejoin="round"
              aria-hidden="true"
            >
              <path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z" />
            </svg>
          </div>
          <div class="brand-text">
            <span class="brand-name">
              Pangkalan LPG <span class="brand-accent">Berkah Jaya</span>
            </span>
            <span class="brand-sub">
              <span>Pemesanan LPG — Pengecer B2B</span>
            </span>
          </div>
        </button>

        <!-- Tengah: Search Bar + Quick Category Filters -->
        <div class="header-search-col">
          <form class="search-form" role="search" @submit.prevent="submitHeaderSearch">
            <input
              v-model="searchQuery"
              type="search"
              class="search-field"
              placeholder="Cari tabung gas (LPG 3 kg Melon, Bright Gas 5,5 kg, 12 kg)..."
              aria-label="Cari varian tabung gas LPG"
            />
            <button
              v-if="searchQuery"
              type="button"
              class="search-clear-btn"
              aria-label="Hapus pencarian"
              @click="clearSearch"
            >
              <AppIcon name="x" size="14" />
            </button>
            <button
              type="submit"
              class="search-submit-btn"
              aria-label="Cari produk"
            >
              <AppIcon name="search" size="18" />
            </button>
          </form>

          <nav class="quick-cats" aria-label="Filter kategori cepat">
            <button
              v-for="cat in quickCategories"
              :key="cat.key"
              type="button"
              :class="['quick-cat-btn', { 'is-active': sizeFilter === cat.key && route.path === '/retailer/catalog' }]"
              @click="applyHeaderCategory(cat.key)"
            >
              {{ cat.label }}
            </button>
          </nav>
        </div>

        <!-- Kanan: Tombol Keranjang Pesanan -->
        <NuxtLink
          to="/retailer/cart"
          class="cart-header-btn"
          :class="{ 'is-active': route.path === '/retailer/cart' }"
          aria-label="Buka keranjang pesanan"
        >
          <span class="cart-icon-wrap">
            <AppIcon name="cart" size="22" />
            <span class="cart-count-badge">
              {{ cartCount > 99 ? '99+' : cartCount }}
            </span>
          </span>
          <span class="cart-copy">
            <span class="cart-copy-label">Keranjang</span>
            <span class="cart-copy-total">{{ formatRupiah(cartTotal) }}</span>
          </span>
        </NuxtLink>
      </div>
    </div>
  </header>
</template>

<style scoped>
.retailer-sticky-header {
  position: sticky;
  top: 0;
  z-index: 45;
  background-color: var(--color-surface);
  box-shadow: var(--shadow-xs);
}

.header-container {
  width: 100%;
  max-width: var(--container-max-width);
  margin: 0 auto;
  padding-left: var(--space-3);
  padding-right: var(--space-3);
}

@media (min-width: 640px) {
  .header-container {
    padding-left: var(--space-6);
    padding-right: var(--space-6);
  }
}

/* 1. TOP UTILITY BAR */
.utility-bar {
  background-color: var(--color-primary-700);
  color: #ECFDF5;
  font-size: 11.5px;
}

.utility-inner {
  min-height: 34px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-3);
}

.utility-info {
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
  color: #D1FAE5;
}

.utility-item {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.utility-item strong {
  color: #FFFFFF;
  font-weight: 700;
}

.utility-dot {
  width: 6px;
  height: 6px;
  border-radius: var(--radius-full);
  background-color: var(--color-primary-400);
  flex-shrink: 0;
}

.utility-sep {
  opacity: 0.4;
  flex-shrink: 0;
}

.hide-xxs {
  display: none;
}

.hide-xs {
  display: none;
}

.hide-md {
  display: none;
}

@media (min-width: 480px) {
  .hide-xxs {
    display: inline;
  }
}

@media (min-width: 640px) {
  .hide-xs {
    display: inline-flex;
  }
}

@media (min-width: 960px) {
  .hide-md {
    display: inline-flex;
  }
}

/* Profile Dropdown (Shopee Style) */
.profile-dropdown-wrap {
  position: relative;
  flex-shrink: 0;
}

.profile-trigger {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  padding: 4px 8px;
  border-radius: var(--radius-sm);
  color: #FFFFFF;
  font-size: 12px;
  font-weight: 600;
  transition: background-color var(--transition-fast);
}

.profile-trigger:hover,
.profile-trigger:focus-visible {
  background-color: var(--color-primary-800);
  outline: none;
}

.profile-avatar {
  position: relative;
  width: 20px;
  height: 20px;
  border-radius: var(--radius-full);
  background-color: var(--color-primary-100);
  color: var(--color-primary-800);
  font-size: 10.5px;
  font-weight: 800;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.notif-dot {
  position: absolute;
  top: -2px;
  right: -2px;
  width: 7px;
  height: 7px;
  border-radius: var(--radius-full);
  background-color: #F59E0B;
  border: 1.5px solid var(--color-primary-700);
}

.profile-label {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  max-width: 140px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

@media (min-width: 640px) {
  .profile-label {
    max-width: 320px;
  }
}

.profile-biz {
  color: #A7F3D0;
  font-weight: 500;
}

.profile-chevron {
  display: inline-flex;
  color: #A7F3D0;
  transition: transform var(--transition-fast);
}

.profile-chevron.is-open {
  transform: rotate(180deg);
}

.profile-dropdown-menu {
  position: absolute;
  right: 0;
  top: calc(100% + 6px);
  width: 224px;
  background-color: var(--color-surface);
  color: var(--color-text);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-lg);
  padding: 6px;
  z-index: 60;
}

/* Segitiga Panah Atas Dropdown ala Shopee */
.profile-dropdown-menu::before {
  content: '';
  position: absolute;
  top: -6px;
  right: 20px;
  width: 11px;
  height: 11px;
  background-color: var(--color-surface);
  border-left: 1px solid var(--color-border);
  border-top: 1px solid var(--color-border);
  transform: rotate(45deg);
}

.dropdown-user-card {
  padding: 8px 10px 9px;
  border-bottom: 1px solid var(--color-border);
  margin-bottom: 4px;
  display: flex;
  flex-direction: column;
  gap: 1px;
}

.dropdown-user-name {
  font-size: 13px;
  font-weight: 700;
  color: var(--color-text);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.dropdown-user-sub {
  font-size: 11px;
  color: var(--color-text-muted);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.dropdown-menu-item {
  width: 100%;
  display: flex;
  align-items: center;
  gap: 9px;
  padding: 8px 10px;
  border-radius: var(--radius-sm);
  font-size: 13px;
  font-weight: 500;
  color: var(--color-text);
  text-decoration: none;
  text-align: left;
  transition: background-color var(--transition-fast), color var(--transition-fast);
}

.dropdown-menu-item.has-badge {
  justify-content: space-between;
}

.item-left {
  display: inline-flex;
  align-items: center;
  gap: 9px;
}

.item-icon {
  color: var(--color-text-subtle);
}

.dropdown-menu-item:hover,
.dropdown-menu-item.is-active {
  background-color: var(--color-primary-50);
  color: var(--color-primary-700);
  font-weight: 600;
}

.dropdown-menu-item:hover .item-icon,
.dropdown-menu-item.is-active .item-icon {
  color: var(--color-primary-600);
}

.dropdown-menu-item.is-danger {
  color: var(--color-danger);
}

.dropdown-menu-item.is-danger .item-icon {
  color: var(--color-danger);
}

.dropdown-menu-item.is-danger:hover {
  background-color: var(--color-danger-bg);
  color: var(--color-danger);
}

.menu-badge {
  font-size: 10.5px;
  font-weight: 700;
  padding: 2px 7px;
  border-radius: var(--radius-full);
  line-height: 1.2;
}

.badge-active {
  background-color: var(--color-primary-100);
  color: var(--color-primary-800);
}

.badge-muted {
  background-color: var(--color-surface-subtle);
  color: var(--color-text-muted);
}

.badge-warning {
  background-color: var(--color-warning-bg);
  color: var(--color-warning);
}

.dropdown-divider {
  height: 1px;
  background-color: var(--color-border);
  margin: 4px 0;
}

.guest-auth-links {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  flex-shrink: 0;
}

.guest-link {
  color: #ECFDF5;
  font-weight: 600;
  font-size: 12px;
  padding: 3px 6px;
  border-radius: var(--radius-xs);
}

.guest-link:hover {
  color: #FFFFFF;
  background-color: var(--color-primary-800);
}

.guest-login-link {
  background-color: rgba(255, 255, 255, 0.14);
  padding: 3px 10px;
}

/* 2. MAIN HEADER BAR */
.main-header-bar {
  background-color: var(--color-surface);
  border-bottom: 1px solid var(--color-border);
}

.main-header-inner {
  display: grid;
  grid-template-columns: 1fr auto;
  grid-template-areas:
    'brand cart'
    'search search';
  align-items: center;
  gap: 10px 12px;
  padding-top: 10px;
  padding-bottom: 10px;
}

@media (min-width: 768px) {
  .main-header-inner {
    grid-template-columns: auto minmax(0, 1fr) auto;
    grid-template-areas: 'brand search cart';
    gap: 20px;
    padding-top: 12px;
    padding-bottom: 12px;
  }
}

.brand-button {
  grid-area: brand;
  display: inline-flex;
  align-items: center;
  gap: 10px;
  text-align: left;
  flex-shrink: 0;
}

.brand-button:focus-visible {
  outline: 2px solid var(--color-primary-600);
  outline-offset: 4px;
  border-radius: var(--radius-md);
}

.brand-logo-box {
  width: 36px;
  height: 36px;
  border-radius: 10px;
  background-color: var(--color-primary-600);
  color: #FFFFFF;
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 2px 6px rgba(5, 150, 105, 0.25);
  transition: background-color var(--transition-fast);
  flex-shrink: 0;
}

@media (min-width: 640px) {
  .brand-logo-box {
    width: 40px;
    height: 40px;
  }
}

.brand-button:hover .brand-logo-box {
  background-color: var(--color-primary-700);
}

.flame-svg {
  width: 20px;
  height: 20px;
  stroke: #FFFFFF;
}

.brand-text {
  display: flex;
  flex-direction: column;
  min-width: 0;
}

.brand-name {
  font-size: 14px;
  font-weight: 800;
  color: var(--color-text);
  line-height: 1.15;
  letter-spacing: -0.015em;
}

@media (min-width: 640px) {
  .brand-name {
    font-size: 16px;
  }
}

.brand-accent {
  color: var(--color-primary-600);
}

.brand-sub {
  font-size: 11px;
  font-weight: 500;
  color: var(--color-text-subtle);
  margin-top: 2px;
}

/* Search & Quick Category Column */
.header-search-col {
  grid-area: search;
  width: 100%;
  max-width: 680px;
  justify-self: center;
}

.search-form {
  display: flex;
  align-items: center;
  border: 2px solid var(--color-primary-600);
  border-radius: var(--radius-md);
  background-color: var(--color-surface);
  overflow: hidden;
  transition: box-shadow var(--transition-fast);
}

.search-form:focus-within {
  box-shadow: 0 0 0 3px rgba(5, 150, 105, 0.14);
}

.search-field {
  flex: 1 1 0;
  min-width: 0;
  padding: 8px 12px;
  border: none;
  background: transparent;
  font-size: 13px;
  color: var(--color-text);
  outline: none;
}

@media (min-width: 640px) {
  .search-field {
    padding: 9px 14px;
    font-size: 13.5px;
  }
}

.search-field::placeholder {
  color: var(--color-text-subtle);
}

.search-clear-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 6px 8px;
  color: var(--color-text-subtle);
}

.search-clear-btn:hover {
  color: var(--color-text);
}

.search-submit-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  background-color: var(--color-primary-600);
  color: #FFFFFF;
  padding: 8px 16px;
  min-height: 36px;
  transition: background-color var(--transition-fast);
  flex-shrink: 0;
}

@media (min-width: 640px) {
  .search-submit-btn {
    padding: 9px 20px;
  }
}

.search-submit-btn:hover {
  background-color: var(--color-primary-700);
}

.quick-cats {
  display: none;
  align-items: center;
  gap: 14px;
  margin-top: 6px;
  flex-wrap: wrap;
}

@media (min-width: 640px) {
  .quick-cats {
    display: flex;
  }
}

.quick-cat-btn {
  font-size: 11.5px;
  font-weight: 500;
  color: var(--color-text-muted);
  transition: color var(--transition-fast);
}

.quick-cat-btn:hover {
  color: var(--color-primary-600);
}

.quick-cat-btn.is-active {
  color: var(--color-primary-700);
  font-weight: 700;
}

/* Cart Button */
.cart-header-btn {
  grid-area: cart;
  display: inline-flex;
  align-items: center;
  gap: 10px;
  padding: 8px 12px;
  border-radius: var(--radius-lg);
  border: 1px solid var(--color-border);
  background-color: var(--color-surface);
  color: var(--color-text);
  text-decoration: none;
  transition: all var(--transition-fast);
  justify-self: end;
}

@media (min-width: 768px) {
  .cart-header-btn {
    padding: 8px 14px;
  }
}

.cart-header-btn:hover,
.cart-header-btn.is-active {
  border-color: var(--color-primary-600);
  background-color: var(--color-primary-50);
  color: var(--color-primary-800);
}

.cart-icon-wrap {
  position: relative;
  display: inline-flex;
  color: var(--color-primary-600);
}

.cart-count-badge {
  position: absolute;
  top: -8px;
  right: -10px;
  min-width: 20px;
  height: 20px;
  padding: 0 5px;
  border-radius: var(--radius-full);
  background-color: var(--color-primary-600);
  color: #FFFFFF;
  border: 2px solid #FFFFFF;
  font-size: 10.5px;
  font-weight: 800;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  line-height: 1;
}

.cart-copy {
  display: none;
  flex-direction: column;
  text-align: left;
  line-height: 1.15;
}

@media (min-width: 768px) {
  .cart-copy {
    display: flex;
  }
}

.cart-copy-label {
  font-size: 10px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  color: var(--color-text-subtle);
}

.cart-copy-total {
  font-size: 13px;
  font-weight: 800;
  color: var(--color-text);
  margin-top: 2px;
  font-variant-numeric: tabular-nums;
}

/* Dropdown animation */
.shopee-pop-enter-active,
.shopee-pop-leave-active {
  transition: opacity 0.16s ease, transform 0.16s ease;
}

.shopee-pop-enter-from,
.shopee-pop-leave-to {
  opacity: 0;
  transform: translateY(-4px);
}
</style>
