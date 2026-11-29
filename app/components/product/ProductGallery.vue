<script setup lang="ts">
import type { Product } from '~/types/models'
import type { ProductVisual } from '~/composables/useProductVisuals'

defineProps<{
  product: Product
  visual: ProductVisual
}>()

const { handleImageError } = useProductVisuals()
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
      <div class="visual-badges">
        <span class="official-badge">Produk Resmi</span>
        <span class="category-badge" :class="visual.badgeClass">{{ visual.category }}</span>
      </div>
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

</style>
