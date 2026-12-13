<script setup lang="ts">
import type { Product } from '~/types/models'
import type { ProductVisual } from '~/composables/useProductVisuals'

defineProps<{
  product: Product
  visual: ProductVisual
}>()

const { handleImageError } = useProductVisuals()
const { cartCount } = useOrders()
</script>

<template>
  <div class="visual-card">
    <div class="visual-frame">
      <img
        v-if="visual.image"
        :src="visual.image"
        :alt="product.name"
        class="product-image"
        @error="handleImageError($event, product)"
      >
      <div v-else class="product-placeholder" :class="visual.iconBgClass">
        {{ visual.shortLabel }}
      </div>
      <nav class="gallery-toolbar" aria-label="Navigasi detail produk">
        <NuxtLink to="/retailer/catalog" class="gallery-icon-button" aria-label="Kembali ke katalog">
          <AppIcon name="arrow-left" size="20" />
        </NuxtLink>
        <div class="gallery-toolbar-actions">
          <ProductShare :title="product.name" />
          <NuxtLink
            to="/retailer/cart"
            class="gallery-icon-button gallery-cart-button"
            :aria-label="`Buka keranjang, ${cartCount} barang`"
          >
            <AppIcon name="cart" size="20" />
            <span v-if="cartCount > 0" class="gallery-cart-count">{{ cartCount > 99 ? '99+' : cartCount }}</span>
          </NuxtLink>
        </div>
      </nav>
      <div class="visual-badges">
        <span class="official-badge">Produk Resmi</span>
        <span class="category-badge" :class="visual.badgeClass">{{ visual.category }}</span>
      </div>
      <span class="gallery-counter">1 / 1</span>
    </div>

  </div>
</template>

<style scoped>
.visual-card {
  background-color: #ffffff;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-xl);
  padding: var(--space-4);
  box-shadow: var(--shadow-xs);
}

.visual-frame {
  position: relative;
  aspect-ratio: 1 / 1;
  border-radius: var(--radius-lg);
  overflow: hidden;
  background-color: #F4F4F5;
}

.product-image {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}

.product-placeholder {
  width: 100%;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 24px;
  font-weight: 800;
}

.visual-badges {
  position: absolute;
  top: 12px;
  left: 12px;
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  z-index: 1;
}

.gallery-toolbar,
.gallery-toolbar-actions {
  display: flex;
  align-items: center;
}

.gallery-toolbar {
  position: absolute;
  top: 12px;
  left: 12px;
  right: 12px;
  z-index: 2;
  justify-content: space-between;
}

.gallery-toolbar-actions {
  gap: 8px;
}

.gallery-icon-button {
  position: relative;
  display: inline-flex;
  width: 42px;
  height: 42px;
  align-items: center;
  justify-content: center;
  border: 1px solid rgba(255, 255, 255, 0.8);
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.9);
  color: var(--color-text);
  text-decoration: none;
  box-shadow: var(--shadow-sm);
}

.gallery-toolbar :deep(button) {
  min-height: 42px;
  border: 1px solid rgba(255, 255, 255, 0.8);
  border-radius: var(--radius-full);
  background: rgba(255, 255, 255, 0.9);
  box-shadow: var(--shadow-sm);
}

.gallery-cart-count {
  position: absolute;
  top: -3px;
  right: -3px;
  min-width: 18px;
  padding: 2px 4px;
  border-radius: var(--radius-full);
  background: var(--color-danger);
  color: #ffffff;
  font-size: 10px;
  font-weight: 800;
  text-align: center;
}

.gallery-counter {
  position: absolute;
  right: 12px;
  bottom: 12px;
  padding: 5px 9px;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-full);
  background: rgba(255, 255, 255, 0.92);
  color: var(--color-text-muted);
  font-size: 12px;
  font-weight: 700;
}

.official-badge {
  font-size: 10px;
  font-weight: 800;
  letter-spacing: 0.02em;
  text-transform: uppercase;
  padding: 4px 9px;
  border-radius: var(--radius-full);
  background-color: var(--color-primary-600);
  color: #ffffff;
  box-shadow: var(--shadow-xs);
}

.category-badge {
  font-size: 10px;
  font-weight: 700;
  padding: 4px 9px;
  border-radius: var(--radius-full);
  color: #ffffff;
  box-shadow: var(--shadow-xs);
}

.badge-emerald { background-color: rgba(5, 150, 105, 0.95); }
.badge-pink { background-color: rgba(219, 39, 119, 0.95); }
.badge-rose { background-color: rgba(225, 29, 72, 0.95); }
.badge-emerald-light { background-color: #D1FAE5; color: #047857; }
.badge-pink-light { background-color: #FCE7F3; color: #BE185D; }
.badge-rose-light { background-color: #FFE4E6; color: #BE123C; }

@media (min-width: 768px) {
  .gallery-toolbar,
  .gallery-counter {
    display: none;
  }
}

@media (max-width: 767px) {
  .visual-card {
    padding: 0;
    border: 0;
    border-radius: 0;
    box-shadow: none;
  }

  .visual-frame {
    aspect-ratio: 1 / 0.96;
    border-radius: 0;
    background: #ffffff;
  }

  .product-image {
    object-fit: contain;
  }

  .visual-badges {
    top: auto;
    bottom: 12px;
    left: 12px;
  }
}

</style>
