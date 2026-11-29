<script setup lang="ts">
const { cartCount } = useOrders()
const { activeOrdersCount } = useRetailerPortal()
</script>

<template>
  <div class="retailer-layout">
    <!-- Sticky Top Header E-Commerce (Shopee-style clean emerald + white) -->
    <RetailerHeader />

    <!-- Full-Width Content Container (Tanpa Sidebar Kiri) -->
    <main class="retailer-content">
      <div class="retailer-container">
        <slot />
      </div>
    </main>

    <!-- Mobile Bottom Navigation Bar (Khusus layar kecil) -->
    <nav class="bottom-nav-bar" aria-label="Navigasi bawah mobile pengecer">
      <NuxtLink to="/retailer/catalog" class="bottom-nav-item" active-class="is-active">
        <span class="bottom-nav-icon"><AppIcon name="layout-grid" size="18" /></span>
        <span class="bottom-nav-label">Katalog</span>
      </NuxtLink>

      <NuxtLink to="/retailer/cart" class="bottom-nav-item" exact-active-class="is-active">
        <span class="bottom-nav-icon nav-icon-wrap">
          <AppIcon name="cart" size="18" />
          <span v-if="cartCount > 0" class="nav-pill">{{ cartCount > 99 ? '99+' : cartCount }}</span>
        </span>
        <span class="bottom-nav-label">Keranjang</span>
      </NuxtLink>

      <NuxtLink to="/retailer/orders" class="bottom-nav-item" active-class="is-active">
        <span class="bottom-nav-icon nav-icon-wrap">
          <AppIcon name="package" size="18" />
          <span v-if="activeOrdersCount > 0" class="nav-pill nav-pill-amber">{{ activeOrdersCount }}</span>
        </span>
        <span class="bottom-nav-label">Pesanan</span>
      </NuxtLink>

      <NuxtLink to="/retailer/complaints" class="bottom-nav-item" exact-active-class="is-active">
        <span class="bottom-nav-icon"><AppIcon name="chat" size="18" /></span>
        <span class="bottom-nav-label">Komplain</span>
      </NuxtLink>

      <NuxtLink to="/profile" class="bottom-nav-item" exact-active-class="is-active">
        <span class="bottom-nav-icon"><AppIcon name="user" size="18" /></span>
        <span class="bottom-nav-label">Profil</span>
      </NuxtLink>
    </nav>

    <!-- Toast Notifications -->
    <ToastContainer />
  </div>
</template>

<style scoped>
.retailer-layout {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  background-color: #F5F5F5;
}

.retailer-content {
  flex: 1 1 auto;
  min-width: 0;
  padding: var(--space-4) var(--space-3);
  padding-bottom: calc(var(--bottom-nav-height) + var(--space-6));
}

@media (min-width: 640px) {
  .retailer-content {
    padding: var(--space-5) var(--space-6);
    padding-bottom: calc(var(--bottom-nav-height) + var(--space-6));
  }
}

@media (min-width: 768px) {
  .retailer-content {
    padding-bottom: var(--space-8);
  }
}

.retailer-container {
  width: 100%;
  max-width: var(--container-max-width);
  margin: 0 auto;
}

/* Mobile Bottom Navigation Bar */
.bottom-nav-bar {
  position: fixed;
  bottom: 0;
  left: 0;
  right: 0;
  height: var(--bottom-nav-height);
  background-color: rgba(255, 255, 255, 0.98);
  backdrop-filter: blur(12px);
  -webkit-backdrop-filter: blur(12px);
  border-top: 1px solid var(--color-border);
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  z-index: 45;
  box-shadow: 0 -2px 10px rgba(0, 0, 0, 0.05);
}

@media (min-width: 768px) {
  .bottom-nav-bar {
    display: none;
  }
}

.bottom-nav-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: 100%;
  color: var(--color-text-muted);
  text-decoration: none;
  font-size: 10.5px;
  font-weight: 600;
  gap: 3px;
  transition: color var(--transition-fast);
}

.bottom-nav-item:hover,
.bottom-nav-item.is-active {
  color: var(--color-primary-600);
  font-weight: 700;
}

.bottom-nav-icon {
  line-height: 1;
}

.nav-icon-wrap {
  position: relative;
  display: inline-flex;
}

.nav-pill {
  position: absolute;
  top: -5px;
  right: -9px;
  background-color: var(--color-primary-600);
  color: #FFFFFF;
  font-size: 9px;
  font-weight: 800;
  border-radius: var(--radius-full);
  padding: 1px 5px;
  line-height: 1.1;
  border: 1.5px solid #FFFFFF;
}

.nav-pill-amber {
  background-color: var(--color-warning);
}

.bottom-nav-label {
  line-height: 1;
}
</style>
