<template>
  <div class="layout-default">
    <header class="public-nav">
      <div class="container nav-container">
        <NuxtLink to="/" class="nav-brand">
          <div class="brand-logo-box">
            <svg xmlns="http://www.w3.org/2000/svg" class="flame-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z"/>
            </svg>
          </div>
          <div class="brand-text-col">
            <span class="brand-title">
              <span class="brand-line-1">Pangkalan LPG</span>
              <span class="brand-line-2">Kebakalan</span>
            </span>
            <span class="brand-subtitle hide-mobile">
              Agen Resmi Pertamina &bull; Mitra B2B
            </span>
          </div>
        </NuxtLink>

        <div class="nav-links">
          <NuxtLink to="/" class="nav-link">Beranda</NuxtLink>
          <NuxtLink to="/login" class="nav-link">Masuk</NuxtLink>
          <NuxtLink to="/register" class="nav-btn">Daftar Pengecer</NuxtLink>
        </div>
      </div>
    </header>

    <main class="default-main">
      <slot />
    </main>

    <footer class="public-footer">
      <div class="container">
        <p class="footer-text">
          &copy; 2026 Pangkalan LPG Kebakalan. Sistem Pemesanan &amp; Manajemen Distribusi B2B Terpercaya.
        </p>
      </div>
    </footer>

    <!-- Toast Notifications Container -->
    <ToastContainer />
  </div>
</template>

<style scoped>
.layout-default {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  background-color: var(--color-bg);
}

.public-nav {
  height: var(--header-height);
  background-color: rgba(255, 255, 255, 0.95);
  backdrop-filter: blur(12px);
  -webkit-backdrop-filter: blur(12px);
  border-bottom: 1px solid var(--color-border);
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  z-index: 30;
}

.nav-container {
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.nav-brand {
  display: flex;
  align-items: center;
  gap: 10px;
  text-decoration: none;
}

.brand-logo-box {
  width: 34px;
  height: 34px;
  border-radius: 9px;
  background-color: #059669;
  color: #ffffff;
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 1px 3px rgba(5, 150, 105, 0.25);
  transition: all 150ms ease;
  flex-shrink: 0;
}

.nav-brand:hover .brand-logo-box {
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
  font-size: 14px;
  line-height: 1.15;
  letter-spacing: -0.01em;
}

.brand-line-1 {
  color: #09090B;
}

.brand-line-2 {
  color: #059669;
  margin-left: 4px;
}

.brand-subtitle {
  font-size: 11px;
  font-weight: 500;
  color: #71717A;
  margin-top: 1px;
}

.nav-links {
  display: flex;
  align-items: center;
  gap: var(--space-2);
}

@media (min-width: 640px) {
  .nav-links {
    gap: var(--space-3);
  }
}

.nav-link {
  font-size: var(--font-size-sm);
  font-weight: 600;
  color: var(--color-text-muted);
  padding: 6px 12px;
  border-radius: var(--radius-md);
  transition: all var(--transition-fast);
}

.nav-link:hover {
  background-color: var(--color-surface-subtle);
  color: var(--color-primary-600);
}

.nav-btn {
  font-size: var(--font-size-sm);
  font-weight: 600;
  background-color: #059669;
  color: #ffffff;
  padding: 8px 16px;
  border-radius: var(--radius-md);
  box-shadow: 0 1px 2px rgba(5, 150, 105, 0.2);
  transition: all var(--transition-fast);
}

.nav-btn:hover {
  background-color: #047857;
  color: #ffffff;
}

.default-main {
  flex: 1 1 auto;
  padding-top: var(--header-height);
}

@media (max-width: 420px) {
  .public-nav {
    height: auto;
  }

  .nav-container {
    height: auto;
    min-height: var(--header-height);
    flex-wrap: wrap;
    row-gap: var(--space-2);
    padding-top: var(--space-2);
    padding-bottom: var(--space-2);
  }

  .nav-links {
    width: 100%;
    justify-content: flex-end;
    gap: var(--space-1);
  }

  .nav-link {
    padding-right: var(--space-2);
    padding-left: var(--space-2);
  }

  .nav-btn {
    padding-right: var(--space-3);
    padding-left: var(--space-3);
    white-space: nowrap;
  }
}

.public-footer {
  padding: var(--space-6) 0;
  border-top: 1px solid var(--color-border);
  background-color: var(--color-surface);
  text-align: center;
}

.footer-text {
  font-size: var(--font-size-xs);
  color: var(--color-text-muted);
}
</style>

