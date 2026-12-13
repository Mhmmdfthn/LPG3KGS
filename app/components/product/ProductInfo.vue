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

function handlePurchase(goToCart = false) {
  if (!currentUser.value || currentUser.value.role !== 'pengecer') {
    navigateTo('/login')
    return
  }
  try {
    addToCart(props.product, quantity.value)
    if (goToCart) {
      navigateTo('/retailer/cart')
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
          <span>Stok {{ formatQuantity(available) }} {{ unitLabel }}</span>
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
      <span class="option-label">Ukuran</span>
      <div class="variant-list">
        <button
          v-for="variant in variants"
          :key="variant.id"
          type="button"
          :class="['option-button', { selected: variant.id === product.id }]"
          @click="navigateTo(`/retailer/catalog/${variant.id}`)"
        >
          {{ formatSizeKg(variant.size_kg) }}
        </button>
      </div>
    </div>

    <div class="facts-grid">
      <div class="fact">
        <span class="fact-label">Stok tersedia</span>
        <strong :class="['fact-value', { 'text-danger': isOutOfStock }]">
          {{ formatQuantity(available) }} {{ unitLabel }}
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
  padding: 8px 20px;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-sm);
  background: #fff;
  font-size: var(--font-size-sm);
  cursor: pointer;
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

@media (max-width: 520px) {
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

  .cta-row {
    flex-direction: column;
  }
}
</style>
