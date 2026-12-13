<script setup lang="ts">
interface Props {
  role: 'admin' | 'karyawan' | 'pengecer'
  title?: string
}

defineProps<Props>()

const emit = defineEmits<{
  (e: 'toggle-sidebar'): void
}>()

const { currentUser, switchRole, logout } = useAuth()
const isRoleModalOpen = ref(false)

const roleNameMap: Record<string, string> = {
  admin: 'Admin / Pemilik',
  karyawan: 'Karyawan',
  pengecer: 'Pengecer B2B'
}
</script>

<template>
  <header class="app-header">
    <div class="header-left">
      <!-- Mobile menu toggle -->
      <button
        type="button"
        class="menu-toggle-btn hide-desktop"
        aria-label="Buka menu navigasi"
        @click="$emit('toggle-sidebar')"
      >
        <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <line x1="4" x2="20" y1="12" y2="12"/><line x1="4" x2="20" y1="6" y2="6"/><line x1="4" x2="20" y1="18" y2="18"/>
        </svg>
      </button>

      <!-- Brand link matching landing page -->
      <NuxtLink to="/" class="brand-link" title="Ke Beranda">
        <div class="brand-logo-box">
          <svg xmlns="http://www.w3.org/2000/svg" class="flame-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z"/>
          </svg>
        </div>
        <div class="brand-text-col hide-mobile">
          <span class="brand-title">
            <span class="brand-line-1">Pangkalan LPG</span>
            <span class="brand-line-2">Kebakalan</span>
          </span>
          <span class="brand-subtitle">
            {{ title || 'Sistem Pangkalan LPG' }}
          </span>
        </div>
      </NuxtLink>

      <span class="header-divider hide-mobile" aria-hidden="true">/</span>
      <h1 class="header-title">{{ title || roleNameMap[role] }}</h1>
    </div>

    <div class="header-right">
      <!-- Role Badge -->
      <div class="role-badge">
        <span class="preview-dot" />
        <span class="role-text">{{ roleNameMap[role] }}</span>
      </div>

      <!-- User Profile Menu -->
      <BaseDropdown align="right">
        <template #trigger="{ isOpen }">
          <div class="user-pill" :class="{ 'is-active': isOpen }">
            <div class="avatar">{{ currentUser?.name ? currentUser.name.charAt(0).toUpperCase() : 'U' }}</div>
            <div class="user-info hide-mobile">
              <span class="user-name">{{ currentUser?.name || 'Tamu' }}</span>
              <span class="user-biz">{{ currentUser?.business_name || roleNameMap[role] }}</span>
            </div>
            <svg class="chevron-svg hide-mobile" xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <path d="m6 9 6 6 6-6"/>
            </svg>
          </div>
        </template>

        <template #default="{ close }">
          <div class="user-dropdown-header">
            <strong>{{ currentUser?.name || 'Tamu' }}</strong>
            <small>{{ currentUser?.contact || '-' }}</small>
            <span class="dropdown-role-tag">{{ roleNameMap[role] }}</span>
          </div>
          <div class="dropdown-divider" />
          <NuxtLink to="/profile" class="dropdown-link" @click="close">
            <svg xmlns="http://www.w3.org/2000/svg" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
            Profil & Sandi
          </NuxtLink>
          <NuxtLink to="/" class="dropdown-link" @click="close">
            <svg xmlns="http://www.w3.org/2000/svg" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>
            Halaman Utama
          </NuxtLink>
          <div class="dropdown-divider" />
          <button class="dropdown-link text-danger" @click="close(); logout()">
            <svg xmlns="http://www.w3.org/2000/svg" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" x2="9" y1="12" y2="12"/></svg>
            Keluar
          </button>
        </template>
      </BaseDropdown>
    </div>
  </header>
</template>

<style scoped>
.app-header {
  height: var(--header-height);
  background-color: rgba(255, 255, 255, 0.95);
  backdrop-filter: blur(12px);
  -webkit-backdrop-filter: blur(12px);
  border-bottom: 1px solid var(--color-border);
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 var(--space-4);
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  z-index: 40;
}

@media (min-width: 640px) {
  .app-header {
    padding: 0 var(--space-6);
  }
}

.header-left {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  min-width: 0;
}

.menu-toggle-btn {
  width: 36px;
  height: 36px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: var(--radius-md);
  color: var(--color-text);
  border: 1px solid var(--color-border);
  background-color: var(--color-surface);
  transition: all var(--transition-fast);
  flex-shrink: 0;
}

.menu-toggle-btn:hover {
  background-color: var(--color-surface-subtle);
  border-color: var(--color-border-dark);
}

.brand-link {
  display: flex;
  align-items: center;
  gap: 10px;
  text-decoration: none;
  flex-shrink: 0;
}

.brand-logo-box {
  width: 30px;
  height: 30px;
  border-radius: 8px;
  background-color: #059669;
  color: #ffffff;
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 1px 3px rgba(5, 150, 105, 0.2);
  transition: all 150ms ease;
  flex-shrink: 0;
}

@media (min-width: 768px) {
  .brand-logo-box {
    width: 36px;
    height: 36px;
    border-radius: 10px;
  }
}

.brand-link:hover .brand-logo-box {
  background-color: #047857;
}

.flame-svg {
  width: 18px;
  height: 18px;
  stroke: #ffffff;
}

.brand-text-col {
  display: flex;
  flex-direction: column;
}

.brand-title {
  font-weight: 800;
  font-size: 13.5px;
  line-height: 1.15;
  letter-spacing: -0.01em;
}

.brand-line-1 {
  color: #09090B;
}

.brand-line-2 {
  color: #059669;
  margin-left: 3px;
}

.brand-subtitle {
  font-size: 11px;
  font-weight: 500;
  color: #71717A;
  margin-top: 1px;
}

.header-divider {
  color: var(--color-border-dark);
  font-weight: 300;
  font-size: 16px;
  margin: 0 2px;
}

.header-title {
  font-size: var(--font-size-base);
  font-weight: 700;
  color: var(--color-text);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.header-right {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  flex-shrink: 0;
}

/* Role badge — netral, tidak memakai warna dekoratif per role */
.role-badge {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 4px 10px;
  border-radius: var(--radius-full);
  font-size: var(--font-size-xs);
  font-weight: 600;
  color: var(--color-text-muted);
  background-color: var(--color-surface-subtle);
  border: 1px solid var(--color-border);
}

.preview-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background-color: var(--color-primary-600);
}

/* User pill */
.user-pill {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  padding: 3px 8px 3px 3px;
  border-radius: var(--radius-full);
  cursor: pointer;
  border: 1px solid var(--color-border);
  background-color: var(--color-surface);
  transition: all var(--transition-fast);
}

.user-pill:hover,
.user-pill.is-active {
  background-color: var(--color-surface-subtle);
  border-color: var(--color-border-dark);
}

.avatar {
  width: 32px;
  height: 32px;
  border-radius: 50%;
  background-color: #059669;
  color: #ffffff;
  display: flex;
  align-items: center;
  justify-content: center;
  font-weight: 700;
  font-size: var(--font-size-xs);
  box-shadow: 0 1px 2px rgba(5, 150, 105, 0.2);
}

.chevron-svg {
  color: var(--color-text-subtle);
  transition: transform var(--transition-fast);
}

.user-pill.is-active .chevron-svg {
  transform: rotate(180deg);
}

.user-info {
  display: flex;
  flex-direction: column;
  text-align: left;
}

.user-name {
  font-size: var(--font-size-xs);
  font-weight: 700;
  color: var(--color-text);
  line-height: 1.2;
}

.user-biz {
  font-size: 10px;
  color: var(--color-text-muted);
}

/* Dropdown items */
.user-dropdown-header {
  padding: var(--space-3);
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.user-dropdown-header strong {
  font-size: var(--font-size-sm);
  color: var(--color-text);
}

.user-dropdown-header small {
  font-size: var(--font-size-xs);
  color: var(--color-text-muted);
}

.dropdown-role-tag {
  display: inline-block;
  align-self: flex-start;
  margin-top: 4px;
  font-size: 10px;
  font-weight: 700;
  text-transform: uppercase;
  color: #059669;
  background-color: #ECFDF5;
  padding: 2px 6px;
  border-radius: 4px;
}

.dropdown-divider {
  height: 1px;
  background-color: var(--color-border);
  margin: var(--space-1) 0;
}

.dropdown-link {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px var(--space-3);
  font-size: var(--font-size-sm);
  color: var(--color-text);
  border-radius: var(--radius-sm);
  transition: background-color var(--transition-fast);
  text-decoration: none;
  border: none;
  background: none;
  width: 100%;
  cursor: pointer;
}

.dropdown-link:hover {
  background-color: var(--color-surface-subtle);
  color: var(--color-primary-600);
}

.dropdown-link.text-danger:hover {
  background-color: var(--color-danger-bg);
  color: var(--color-danger);
}
</style>

