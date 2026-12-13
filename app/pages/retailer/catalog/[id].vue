<script setup lang="ts">
import { formatRupiah, formatSizeKg } from '~/composables/useFormatters'

definePageMeta({
  layout: 'retailer',
})

const route = useRoute()
const { products, ensureLoaded } = useProducts()
const { getProductAvailableQty } = useOrders()
const { getVisual } = useProductVisuals()

await ensureLoaded().catch(() => {})

// Detail retailer hanya boleh menampilkan produk yang masih aktif di katalog.
// Produk nonaktif diperlakukan sama seperti ID yang tidak ditemukan.
const product = computed(() => products.value.find(
  p => p.id === String(route.params.id) && p.active,
))
const visual = computed(() => product.value ? getVisual(product.value.size_kg, product.value.name, product.value.image_url) : null)
const available = computed(() => product.value ? getProductAvailableQty(product.value.id) : 0)
const isOutOfStock = computed(() => available.value <= 0)
const isLow = computed(() => !!product.value && available.value > 0 && available.value < product.value.minimum_stock)
const statusLabel = computed(() => isOutOfStock.value ? 'Stok Habis' : isLow.value ? 'Stok Terbatas' : 'Tersedia')
const statusVariant = computed<'success' | 'warning' | 'danger'>(() =>
  isOutOfStock.value ? 'danger' : isLow.value ? 'warning' : 'success',
)
const sizeVariants = computed(() => products.value
  .filter(item => item.active && item.size_kg !== null)
  .sort((a, b) => (a.size_kg ?? 0) - (b.size_kg ?? 0)))
const relatedProducts = computed(() => products.value
  .filter(item => item.active && item.id !== String(route.params.id))
  .sort((a, b) => (a.size_kg ?? Infinity) - (b.size_kg ?? Infinity))
  .slice(0, 3))

useHead(() => ({
  title: product.value ? `${product.value.name} - Katalog LPG` : 'Produk Tidak Ditemukan',
}))
</script>

<template>
  <div class="product-detail-page">
    <nav class="breadcrumb" aria-label="Breadcrumb">
      <NuxtLink to="/retailer/catalog" class="breadcrumb-link">Katalog</NuxtLink>
      <AppIcon name="arrow-right" size="12" />
      <span class="breadcrumb-current">{{ product?.name || 'Rincian Produk' }}</span>
    </nav>

    <ErrorState
      v-if="!product"
      title="Produk Tidak Ditemukan"
      description="Produk tidak tersedia atau sudah dinonaktifkan. Silakan kembali ke katalog untuk melihat produk lain."
    >
      <template #actions>
        <NuxtLink to="/retailer/catalog">
          <BaseButton variant="secondary">Kembali ke Katalog</BaseButton>
        </NuxtLink>
      </template>
    </ErrorState>

    <div v-else-if="visual" class="detail-shell">
      <div class="detail-grid">
        <ProductGallery :product="product" :visual="visual" />
        <ProductInfo
          :product="product"
          :visual="visual"
          :variants="sizeVariants"
          :available="available"
          :status-label="statusLabel"
          :status-variant="statusVariant"
          :is-out-of-stock="isOutOfStock"
        />
      </div>

      <ProductSpecs
        :product="product"
        :visual="visual"
        :available="available"
        :status-label="statusLabel"
      />

      <ProductTutorials v-if="product.size_kg !== null" :size-kg="product.size_kg" />

      <ProductReviews :product-id="product.id" :product-name="product.name" />

      <ProductComplaint :product-id="product.id" :product-name="product.name" />

      <section v-if="relatedProducts.length" class="related-products panel">
        <div class="related-header">
          <div>
            <span class="related-subtag">Pilihan Lainnya</span>
            <h2 class="related-title">Produk Lain yang Bisa Dipilih</h2>
          </div>
          <NuxtLink to="/retailer/catalog" class="related-all-link">
            Lihat Semua
            <AppIcon name="arrow-right" size="14" />
          </NuxtLink>
        </div>

        <div
          class="related-grid"
          role="region"
          aria-label="Produk lain yang bisa dipilih; geser ke samping"
          tabindex="0"
        >
          <NuxtLink
            v-for="item in relatedProducts"
            :key="item.id"
            :to="`/retailer/catalog/${item.id}`"
            class="related-card"
          >
            <div class="related-image-wrap">
              <img
                v-if="getVisual(item.size_kg, item.name, item.image_url).image"
                :src="getVisual(item.size_kg, item.name, item.image_url).image"
                :alt="item.name"
                class="related-image"
              >
              <span v-else class="related-placeholder">
                {{ getVisual(item.size_kg, item.name, item.image_url).shortLabel }}
              </span>
              <span class="related-size">{{ item.size_kg === null ? 'Aksesoris' : formatSizeKg(item.size_kg) }}</span>
            </div>
            <div class="related-content">
              <h3 class="related-name">{{ item.name }}</h3>
              <p class="related-category">{{ getVisual(item.size_kg, item.name, item.image_url).category }}</p>
              <div class="related-meta">
                <strong class="related-price">{{ formatRupiah(item.price) }}</strong>
                <span class="related-stock">
                  {{ getProductAvailableQty(item.id) }} tersedia
                </span>
              </div>
            </div>
          </NuxtLink>
        </div>
      </section>

    </div>
  </div>
</template>

<style scoped>
.product-detail-page {
  display: flex;
  flex-direction: column;
  gap: var(--space-5);
  font-family: var(--font-sans);
}

.breadcrumb {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: var(--font-size-sm);
  color: var(--color-text-muted);
}

.breadcrumb-link {
  color: var(--color-primary-700);
  font-weight: 600;
  text-decoration: none;
}

.breadcrumb-link:hover {
  text-decoration: underline;
}

.breadcrumb-current {
  color: var(--color-text);
  font-weight: 600;
}

.detail-shell {
  display: flex;
  flex-direction: column;
  gap: var(--space-5);
}

.detail-grid {
  display: grid;
  grid-template-columns: 1fr;
  gap: var(--space-5);
  align-items: start;
  min-width: 0;
}

@media (min-width: 900px) {
  .detail-grid {
    grid-template-columns: minmax(0, 1fr) minmax(0, 1.15fr);
    gap: var(--space-6);
  }
}

.detail-actions {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-3);
  flex-wrap: wrap;
  padding-top: var(--space-2);
}

.panel {
  background: #ffffff;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-xl);
  box-shadow: var(--shadow-xs);
}

.related-products {
  padding: var(--space-5);
}

.related-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-4);
  margin-bottom: var(--space-4);
}

.related-subtag {
  display: block;
  margin-bottom: 3px;
  color: var(--color-primary-700);
  font-size: 11px;
  font-weight: 800;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}

.related-title {
  font-size: var(--font-size-lg);
  line-height: 1.25;
}

.related-all-link {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  color: var(--color-primary-700);
  font-size: var(--font-size-sm);
  font-weight: 700;
  text-decoration: none;
  white-space: nowrap;
}

.related-all-link:hover {
  text-decoration: underline;
}

.related-grid {
  display: grid;
  grid-template-columns: 1fr;
  gap: var(--space-3);
}

.related-card {
  display: grid;
  grid-template-columns: 112px minmax(0, 1fr);
  min-width: 0;
  overflow: hidden;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
  background: #ffffff;
  color: inherit;
  text-decoration: none;
  transition: border-color 160ms ease, box-shadow 160ms ease, transform 160ms ease;
}

.related-card:hover {
  border-color: var(--color-primary-300);
  box-shadow: var(--shadow-sm);
  transform: translateY(-2px);
}

.related-image-wrap {
  position: relative;
  min-height: 112px;
  overflow: hidden;
  background: #f4f4f5;
}

.related-image,
.related-placeholder {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: flex;
  align-items: center;
  justify-content: center;
  font-weight: 800;
}

.related-size {
  position: absolute;
  right: 8px;
  bottom: 8px;
  padding: 3px 7px;
  border-radius: var(--radius-full);
  background: rgba(9, 9, 11, 0.78);
  color: #ffffff;
  font-size: 10px;
  font-weight: 800;
}

.related-content {
  min-width: 0;
  display: flex;
  flex-direction: column;
  justify-content: center;
  padding: var(--space-3);
}

.related-name {
  overflow: hidden;
  font-size: var(--font-size-sm);
  line-height: 1.35;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.related-category {
  margin-top: 2px;
  color: var(--color-text-muted);
  font-size: 12px;
}

.related-meta {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 8px;
  margin-top: var(--space-3);
}

.related-price {
  color: var(--color-primary-700);
  font-size: 15px;
}

.related-stock {
  color: var(--color-text-muted);
  font-size: 11px;
  white-space: nowrap;
}

@media (min-width: 700px) {
  .related-grid {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }

  .related-card {
    display: flex;
    flex-direction: column;
  }

  .related-image-wrap {
    height: 150px;
  }
}

@media (max-width: 767px) {
  .related-grid {
    grid-template-columns: none;
    grid-auto-columns: minmax(240px, 82%);
    grid-auto-flow: column;
    overflow-x: auto;
    overscroll-behavior-x: contain;
    padding-bottom: 4px;
    scroll-snap-type: x mandatory;
    scrollbar-width: none;
  }

  .related-grid::-webkit-scrollbar {
    display: none;
  }

  .related-card {
    scroll-snap-align: start;
  }
}

@media (max-width: 520px) {
  .product-detail-page {
    gap: 0;
  }

  .breadcrumb {
    display: none;
  }

  .detail-shell {
    gap: var(--space-4);
  }

  .detail-grid {
    gap: 0;
  }

  .detail-grid > * {
    min-width: 0;
  }

  .related-header {
    align-items: flex-end;
  }

  .related-products {
    padding: var(--space-4);
  }

  .related-card {
    grid-template-columns: 96px minmax(0, 1fr);
  }

  .related-meta {
    align-items: flex-start;
    flex-direction: column;
  }
}
</style>
