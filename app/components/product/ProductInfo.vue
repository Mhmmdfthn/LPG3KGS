<script setup lang="ts">
import type { Product } from '~/types/models'
import type { ProductVisual } from '~/composables/useProductVisuals'

const props = defineProps<{
  product: Product
  visual: ProductVisual
  variants: Product[]
  available: number
  statusLabel: string
  statusVariant: 'success' | 'warning' | 'danger'
  isOutOfStock: boolean
}>()

const { currentUser } = useAuth()
const { addToCart } = useOrders()
const { showSuccess, showError } = useNotification()
const { getVisual, handleImageError } = useProductVisuals()

const quantity = ref(1)
const isAccessory = computed(() => props.product.size_kg === null)
const unitLabel = computed(() => isAccessory.value ? 'unit' : 'tabung')

watch(() => props.product.id, () => { quantity.value = 1 })
watch(() => props.available, (next) => {
  if (quantity.value > next) quantity.value = Math.max(1, next)
})

function updateQty(delta: number) {
  quantity.value = Math.max(1, Math.min(props.available, quantity.value + delta))
}

function getVariantVisual(variant: Product) {
  return getVisual(variant.size_kg, variant.name, variant.image_url)
}

async function handlePurchase(goToCart = false) {
  if (!currentUser.value || currentUser.value.role !== 'pengecer') {
    navigateTo('/login')
    return
  }
  try {
    await addToCart(props.product, quantity.value)
    if (goToCart) {
      await navigateTo('/retailer/cart')
      return
    }
    showSuccess(`${quantity.value} ${unitLabel.value} ${props.product.name} ditambahkan ke keranjang.`, 'Ditambahkan')
  } catch (error: unknown) {
    showError(error instanceof Error ? error.message : 'Gagal menambahkan ke keranjang.')
  }
}
</script>

<template>
  <div class="info-col">
    <div class="title-row">
      <div>
        <h1 class="product-name">{{ product.name }}</h1>
        <div class="meta-row">
          <span v-if="!isAccessory">{{ formatSizeKg(product.size_kg) }}</span>
          <span v-if="!isAccessory" class="meta-divider" />
          <span>{{ visual.category }}</span>
          <span class="meta-divider" />
          <span>Stok {{ formatQuantity(available, unitLabel) }}</span>
        </div>
      </div>
      <div class="title-actions">
        <StatusBadge :variant="statusVariant" :label="statusLabel" size="sm" />
        <ProductShare :title="product.name" />
      </div>
    </div>

    <p class="product-description">{{ visual.description }}</p>

    <div class="price-box">
      <span class="price-value">{{ formatRupiah(product.price) }}</span>
      <span class="price-unit">/ {{ unitLabel }}</span>
    </div>

    <div class="service-list">
      <div class="service-row">
        <span class="service-label">Pengambilan</span>
        <span><strong>Antar atau ambil di pangkalan</strong><small>Pilih saat checkout</small></span>
      </div>
      <div class="service-row">
        <span class="service-label">Jaminan</span>
        <span><strong>Produk resmi &amp; stok terverifikasi</strong><small>Cek fisik saat serah terima</small></span>
      </div>
    </div>

    <div v-if="!isAccessory" class="option-row">
      <span class="option-label">Variasi ukuran</span>
      <div class="variant-list" role="group" aria-label="Pilih ukuran produk">
        <button
          v-for="variant in variants"
          :key="variant.id"
          type="button"
          :class="['option-button', { selected: variant.id === product.id }]"
          :aria-label="`Pilih ${variant.name}`"
          :aria-pressed="variant.id === product.id"
          @click="navigateTo(`/retailer/catalog/${variant.id}`)"
        >
          <span class="variant-image-wrap">
            <img
              v-if="getVariantVisual(variant).image"
              :src="getVariantVisual(variant).image"
              alt=""
              @error="handleImageError($event, variant)"
            >
            <span v-else>{{ getVariantVisual(variant).shortLabel }}</span>
          </span>
          <span class="variant-copy">
            <strong>{{ formatSizeKg(variant.size_kg) }}</strong>
            <small>{{ variant.name }}</small>
          </span>
        </button>
      </div>
    </div>

    <div class="facts-grid">
      <div class="fact">
        <span class="fact-label">Stok tersedia</span>
        <strong :class="['fact-value', { 'text-danger': isOutOfStock }]">
          {{ formatQuantity(available, unitLabel) }}
        </strong>
      </div>
      <div class="fact">
        <span class="fact-label">{{ isAccessory ? 'Jenis' : 'Ukuran' }}</span>
        <strong class="fact-value">{{ isAccessory ? 'Aksesoris' : formatSizeKg(product.size_kg) }}</strong>
      </div>
      <div class="fact">
        <span class="fact-label">Kategori</span>
        <strong class="fact-value">{{ visual.category }}</strong>
      </div>
    </div>

    <div v-if="!isOutOfStock" class="buy-box">
      <span class="option-label">Kuantitas</span>
      <div class="purchase-row">
        <div class="qty-control">
          <button
            type="button"
            class="qty-btn"
            :disabled="quantity <= 1"
            aria-label="Kurangi jumlah"
            @click="updateQty(-1)"
          >
            −
          </button>
          <input
            class="qty-field"
            type="number"
            :value="quantity"
            min="1"
            :max="available"
            readonly
            aria-label="Jumlah barang"
          >
          <button
            type="button"
            class="qty-btn"
            :disabled="quantity >= available"
            aria-label="Tambah jumlah"
            @click="updateQty(1)"
          >
            +
          </button>
        </div>

        <div class="cta-row">
          <BaseButton variant="secondary" size="lg" @click="handlePurchase()">
            <AppIcon name="shopping-bag" size="16" /> Masukkan Keranjang
          </BaseButton>
          <BaseButton variant="primary" size="lg" @click="handlePurchase(true)">
            Beli Sekarang
          </BaseButton>
        </div>
      </div>
    </div>

    <div v-else class="out-of-stock-box">
      <AppIcon name="alert-triangle" size="18" />
      <span>Stok sedang kosong. Silakan cek kembali setelah pasokan agen berikutnya.</span>
    </div>

    <p class="stock-note">
      *Stok penuh fisik yang belum dialokasikan untuk pesanan lain. Pengambilan dapat diantar pangkalan atau diambil langsung sesuai pilihan saat checkout.
    </p>

    <div class="mobile-purchase-bar" aria-label="Aksi pembelian">
      <button
        type="button"
        class="mobile-add-cart"
        :disabled="isOutOfStock"
        aria-label="Masukkan ke keranjang"
        @click="handlePurchase()"
      >
        <AppIcon name="shopping-bag" size="19" />
        <span>Keranjang</span>
      </button>
      <button
        type="button"
        class="mobile-buy-button"
        :disabled="isOutOfStock"
        @click="handlePurchase(true)"
      >
        {{ isOutOfStock ? 'Stok Habis' : 'Beli Sekarang' }}
      </button>
    </div>
  </div>
</template>

<style scoped>
.info-col {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
  background-color: #ffffff;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-xl);
  padding: var(--space-5);
  box-shadow: var(--shadow-xs);
}

.title-row {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: var(--space-3);
  flex-wrap: wrap;
}

.title-actions {
  display: flex;
  align-items: center;
  gap: var(--space-2);
}

.product-name {
  font-size: var(--font-size-xl);
  font-weight: 800;
  color: var(--color-text);
  line-height: 1.2;
  margin: 0;
}

.meta-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 7px;
  margin-top: 8px;
  color: var(--color-text-muted);
  font-size: var(--font-size-xs);
}

.meta-divider {
  width: 1px;
  height: 12px;
  background-color: var(--color-border);
}

.product-description {
  font-size: var(--font-size-sm);
  color: var(--color-text-muted);
  line-height: 1.55;
  margin: 0;
}

.price-box {
  display: flex;
  align-items: baseline;
  gap: 6px;
  padding: var(--space-3) 0;
  border-top: 1px dashed var(--color-border);
  border-bottom: 1px dashed var(--color-border);
}

.price-value {
  font-size: var(--font-size-2xl);
  font-weight: 800;
  color: var(--color-primary-700);
}

.price-unit {
  font-size: var(--font-size-sm);
  color: var(--color-text-muted);
}

.service-list {
  border-top: 1px solid var(--color-border);
  border-bottom: 1px solid var(--color-border);
  padding: 10px 0;
}

.service-row {
  display: flex;
  gap: 10px;
  padding: 6px 0;
  font-size: var(--font-size-sm);
}

.service-row > span:last-child {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.service-row small {
  color: var(--color-text-subtle);
  font-size: 11px;
}

.option-row {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 12px;
  padding-top: 4px;
}

.option-label {
  color: var(--color-text-muted);
  font-size: var(--font-size-sm);
  min-width: 88px;
}

.variant-list {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.option-button {
  display: inline-flex;
  align-items: center;
  padding: 8px 20px;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-sm);
  background: #fff;
  font-size: var(--font-size-sm);
  cursor: pointer;
}

.variant-image-wrap {
  display: none;
}

.variant-copy {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}

.variant-copy small {
  display: none;
}

.option-button.selected {
  color: var(--color-primary-700);
  border-color: var(--color-primary-600);
  box-shadow: 0 0 0 1px var(--color-primary-600);
}

.facts-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: var(--space-2);
}

.fact {
  display: flex;
  flex-direction: column;
  gap: 2px;
  background-color: var(--color-surface-subtle);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  padding: var(--space-2) var(--space-3);
}

.fact-label {
  font-size: 10.5px;
  color: var(--color-text-subtle);
  text-transform: uppercase;
  letter-spacing: 0.03em;
}

.fact-value {
  font-size: var(--font-size-sm);
  color: var(--color-text);
}

.text-danger {
  color: var(--color-danger);
}

.buy-box {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
  margin-top: var(--space-1);
}

.purchase-row {
  display: flex;
  align-items: center;
  gap: 12px;
}

.cta-row {
  display: flex;
  flex: 1 1 auto;
  gap: 10px;
  min-width: 0;
}

.cta-row > * {
  flex: 1 1 0;
}

.qty-control {
  display: inline-flex;
  align-items: center;
  align-self: flex-start;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  overflow: hidden;
  background-color: var(--color-surface);
}

.qty-btn {
  width: 40px;
  height: 40px;
  border: none;
  background-color: var(--color-surface-subtle);
  color: var(--color-text);
  font-size: 18px;
  font-weight: 700;
  cursor: pointer;
}

.qty-btn:hover:not(:disabled) {
  background-color: var(--color-primary-100);
}

.qty-btn:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}

.qty-field {
  width: 54px;
  height: 40px;
  border: none;
  border-left: 1px solid var(--color-border);
  border-right: 1px solid var(--color-border);
  text-align: center;
  font-size: var(--font-size-sm);
  font-weight: 700;
  color: var(--color-text);
  background-color: #ffffff;
}

.out-of-stock-box {
  display: flex;
  align-items: flex-start;
  gap: var(--space-2);
  padding: var(--space-3);
  border-radius: var(--radius-md);
  background-color: var(--color-danger-bg);
  border: 1px solid var(--color-danger-border);
  color: var(--color-danger);
  font-size: var(--font-size-sm);
}

.stock-note {
  font-size: 11px;
  color: var(--color-text-subtle);
  line-height: 1.45;
  margin: 0;
}

.mobile-purchase-bar {
  display: none;
}

@media (max-width: 520px) {
  .info-col {
    gap: 14px;
    padding: 16px 16px 24px;
    border: 0;
    border-top: 1px solid var(--color-border);
    border-radius: 0;
    box-shadow: none;
  }

  .price-box {
    order: 1;
    padding: 0;
    border: 0;
  }

  .price-value {
    color: var(--color-primary-700);
    font-size: 26px;
  }

  .title-row {
    order: 2;
  }

  .product-name {
    font-size: 19px;
  }

  .title-actions {
    display: none;
  }

  .product-description {
    order: 3;
  }

  .option-row {
    order: 4;
    align-items: stretch;
    flex-direction: column;
    gap: 8px;
    min-width: 0;
  }

  .option-label {
    min-width: 0;
    color: var(--color-text);
    font-size: 13px;
    font-weight: 800;
    text-transform: uppercase;
  }

  .variant-list {
    flex-wrap: nowrap;
    width: 100%;
    min-width: 0;
    gap: 8px;
    margin: 0;
    overflow-x: auto;
    padding: 2px 0 8px;
    scrollbar-width: none;
  }

  .variant-list::-webkit-scrollbar {
    display: none;
  }

  .option-button {
    flex: 0 0 86px;
    min-width: 0;
    flex-direction: column;
    gap: 5px;
    padding: 6px;
    border-radius: var(--radius-md);
  }

  .variant-image-wrap {
    display: flex;
    width: 70px;
    height: 58px;
    align-items: center;
    justify-content: center;
    overflow: hidden;
    border-radius: var(--radius-sm);
    background: var(--color-surface-subtle);
    color: var(--color-text-muted);
    font-size: 11px;
    font-weight: 700;
  }

  .variant-image-wrap img {
    width: 100%;
    height: 100%;
    object-fit: contain;
  }

  .variant-copy {
    width: 100%;
    text-align: center;
  }

  .variant-copy strong {
    font-size: 12px;
  }

  .variant-copy small {
    display: block;
    overflow: hidden;
    color: var(--color-text-muted);
    font-size: 9px;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .service-list {
    order: 5;
    padding: 0;
    border: 0;
  }

  .service-row {
    align-items: center;
    min-height: 48px;
    padding: 10px 0;
    border-top: 1px solid var(--color-border);
  }

  .facts-grid {
    order: 6;
  }

  .buy-box {
    order: 7;
  }

  .cta-row {
    display: none;
  }

  .stock-note {
    order: 8;
  }

  .facts-grid {
    grid-template-columns: 1fr 1fr;
  }

  .facts-grid .fact:last-child {
    grid-column: 1 / -1;
  }

  .purchase-row {
    align-items: stretch;
    flex-direction: column;
  }

  .mobile-purchase-bar {
    position: fixed;
    z-index: 60;
    right: 0;
    bottom: 0;
    left: 0;
    display: grid;
    grid-template-columns: 82px minmax(0, 1fr);
    gap: 8px;
    padding: 9px 12px calc(9px + env(safe-area-inset-bottom));
    border-top: 1px solid var(--color-border);
    background: rgba(255, 255, 255, 0.98);
    box-shadow: 0 -4px 16px rgba(0, 0, 0, 0.08);
  }

  .mobile-add-cart,
  .mobile-buy-button {
    display: inline-flex;
    min-width: 0;
    min-height: 48px;
    align-items: center;
    justify-content: center;
    gap: 5px;
    border: 0;
    border-radius: var(--radius-md);
    font: inherit;
    font-weight: 800;
  }

  .mobile-add-cart {
    flex-direction: column;
    background: var(--color-primary-100);
    color: var(--color-primary-700);
    font-size: 10px;
  }

  .mobile-buy-button {
    padding: 0 12px;
    background: var(--color-primary-600);
    color: #ffffff;
    font-size: var(--font-size-base);
  }

  .mobile-add-cart:disabled,
  .mobile-buy-button:disabled {
    cursor: not-allowed;
    opacity: 0.55;
  }
}
</style>
