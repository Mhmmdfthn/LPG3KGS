<script setup lang="ts">
import { formatRupiah, formatQuantity } from '~/composables/useFormatters'
import type { Product } from '~/types/models'

definePageMeta({
  layout: 'retailer'
})

const { products } = useProducts()
const { cartCount, cartTotal, addToCart, getProductAvailableQty } = useOrders()
const { showSuccess, showError } = useNotification()

// ─── Filter & Search ──────────────────────────────────────────────
const searchQuery = ref('')
const sizeFilter = ref<'ALL' | '3' | '5.5' | '12'>('ALL')

const sizeOptions = [
  { key: 'ALL', label: 'Semua Produk' },
  { key: '3', label: '3 kg (Melon)' },
  { key: '5.5', label: '5,5 kg' },
  { key: '12', label: '12 kg' }
] as const

// ─── Visual produk mengikuti katalog landing page ────────────────
// Model Product belum punya field gambar/deskripsi, jadi visual
// diturunkan dari ukuran tabung agar konsisten dengan landing page.
interface ProductVisual {
  shortLabel: string
  category: string
  image: string
  fallback: string
  badgeClass: string
  iconBgClass: string
  description: string
}

const fallbackSvgs: Record<string, string> = {
  '3 KG': 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="600" height="400" viewBox="0 0 600 400"><rect width="600" height="400" fill="%23059669"/><text x="50%" y="45%" dominant-baseline="middle" text-anchor="middle" font-family="sans-serif" font-weight="bold" font-size="28" fill="%23ffffff">LPG 3 kg (Melon)</text><text x="50%" y="60%" dominant-baseline="middle" text-anchor="middle" font-family="sans-serif" font-size="16" fill="%23A7F3D0">Distribusi Resmi Subsidi</text></svg>',
  '5,5 KG': 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="600" height="400" viewBox="0 0 600 400"><rect width="600" height="400" fill="%23DB2777"/><text x="50%" y="45%" dominant-baseline="middle" text-anchor="middle" font-family="sans-serif" font-weight="bold" font-size="28" fill="%23ffffff">Bright Gas 5,5 kg</text><text x="50%" y="60%" dominant-baseline="middle" text-anchor="middle" font-family="sans-serif" font-size="16" fill="%23FBCFE8">Non-Subsidi Katup Ganda</text></svg>',
  '12 KG': 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="600" height="400" viewBox="0 0 600 400"><rect width="600" height="400" fill="%23E11D48"/><text x="50%" y="45%" dominant-baseline="middle" text-anchor="middle" font-family="sans-serif" font-weight="bold" font-size="28" fill="%23ffffff">Bright Gas 12 kg</text><text x="50%" y="60%" dominant-baseline="middle" text-anchor="middle" font-family="sans-serif" font-size="16" fill="%23FECDD3">Kapasitas Besar UMKM</text></svg>'
}

const productVisuals: Record<string, ProductVisual> = {
  '3': {
    shortLabel: '3 KG',
    category: 'Subsidi',
    image: '/images/gas-3kg.jpg',
    fallback: fallbackSvgs['3 KG']!,
    badgeClass: 'badge-emerald',
    iconBgClass: 'badge-emerald-light',
    description: 'Tabung gas bersubsidi untuk rumah tangga, usaha mikro, dan mitra pengecer resmi terdaftar.'
  },
  '5.5': {
    shortLabel: '5,5 KG',
    category: 'Non-Subsidi',
    image: '/images/bright-gas-5-5kg.jpg',
    fallback: fallbackSvgs['5,5 KG']!,
    badgeClass: 'badge-pink',
    iconBgClass: 'badge-pink-light',
    description: 'Tabung gas praktis dengan teknologi katup ganda (Double Spindle Valve) yang lebih aman.'
  },
  '12': {
    shortLabel: '12 KG',
    category: 'Non-Subsidi',
    image: '/images/bright-gas-12kg.jpg',
    fallback: fallbackSvgs['12 KG']!,
    badgeClass: 'badge-rose',
    iconBgClass: 'badge-rose-light',
    description: 'Kapasitas besar untuk kebutuhan rumah tangga intensif dan pelaku UMKM kuliner.'
  }
}

const defaultVisual: ProductVisual = {
  shortLabel: 'LPG',
  category: 'Pangkalan',
  image: '',
  fallback: fallbackSvgs['3 KG']!,
  badgeClass: 'badge-emerald',
  iconBgClass: 'badge-emerald-light',
  description: 'Tabung gas LPG resmi pangkalan untuk kebutuhan mitra pengecer.'
}

function getVisual(sizeKg: number): ProductVisual {
  return productVisuals[String(sizeKg)] || defaultVisual
}

function handleImageError(event: Event, product: Product) {
  const target = event.target as HTMLImageElement | null
  if (!target || target.dataset.fallbackApplied) return
  target.dataset.fallbackApplied = 'true'
  target.src = getVisual(Number(product.size_kg)).fallback
}

// Hanya tampilkan produk aktif di katalog Pengecer (PRD Rule)
const catalogProducts = computed(() => {
  return products.value
    .filter(p => p.active)
    .map(p => {
      const available = getProductAvailableQty(p.id)
      return {
        ...p,
        visual: getVisual(Number(p.size_kg)),
        available_qty: available,
        is_out_of_stock: available <= 0,
        is_low: available > 0 && available < p.minimum_stock
      }
    })
    .filter(p => {
      if (sizeFilter.value !== 'ALL' && String(p.size_kg) !== sizeFilter.value) {
        return false
      }
      if (searchQuery.value.trim()) {
        const q = searchQuery.value.trim().toLowerCase()
        return (
          p.name.toLowerCase().includes(q) ||
          String(p.size_kg).includes(q) ||
          p.visual.category.toLowerCase().includes(q)
        )
      }
      return true
    })
})

// State kuantitas per produk
const quantities = reactive<Record<string, number>>({})

// Inisialisasi kuantitas default 1
watchEffect(() => {
  products.value.forEach(p => {
    if (!quantities[p.id]) {
      quantities[p.id] = 1
    }
  })
})

function updateQty(productId: string, delta: number, maxAvailable: number) {
  const current = quantities[productId] || 1
  const updated = Math.max(1, Math.min(maxAvailable, current + delta))
  quantities[productId] = updated
}

function handleAddToCart(product: Product & { available_qty: number }) {
  const qty = quantities[product.id] || 1
  try {
    addToCart(product, qty)
    showSuccess(
      `${qty} tabung ${product.name} berhasil ditambahkan ke keranjang.`,
      'Ditambahkan ke Keranjang'
    )
    // Kembalikan input quantity ke 1
    quantities[product.id] = 1
  } catch (e: unknown) {
    showError(e instanceof Error ? e.message : 'Gagal menambahkan ke keranjang.')
  }
}
</script>

<template>
  <div class="retailer-catalog-page">
    <!-- 1. HERO KATALOG (selaras dengan landing page) -->
    <section class="catalog-hero anim-enter">
      <div class="hero-badge">
        <span class="ping-wrap">
          <span class="ping-circle"></span>
          <span class="ping-dot"></span>
        </span>
        <span>Sistem Pemesanan Mitra Pengecer Resmi</span>
      </div>

      <div class="hero-main">
        <div class="hero-content">
          <h1 class="hero-title">
            Katalog Pemesanan <span class="text-gradient">LPG</span>
          </h1>
          <p class="hero-subtitle">
            Pesan tabung gas LPG resmi pangkalan. Stok yang ditampilkan adalah
            <strong>stok penuh fisik yang siap dipesan</strong> saat ini, dengan harga grosir khusus mitra terdaftar.
          </p>
        </div>

        <NuxtLink to="/retailer/cart" class="cart-cta">
          <span class="cart-cta-icon"><AppIcon name="shopping-bag" size="20" /></span>
          <span class="cart-cta-copy">
            <span class="cart-cta-label">Keranjang ({{ cartCount }})</span>
            <span class="cart-cta-total">{{ formatRupiah(cartTotal) }}</span>
          </span>
          <svg xmlns="http://www.w3.org/2000/svg" class="cart-cta-arrow" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
            <path d="M5 12h14"/><path d="m12 5 7 7-7 7"/>
          </svg>
        </NuxtLink>
      </div>

      <div class="hero-metrics">
        <div class="metric-item">
          <p class="metric-val">Rabu & Sabtu</p>
          <p class="metric-lbl">Jadwal Pasokan Agen</p>
        </div>
        <div class="metric-item">
          <p class="metric-val">3 Varian</p>
          <p class="metric-lbl">3 kg, 5,5 kg & 12 kg</p>
        </div>
        <div class="metric-item">
          <p class="metric-val">Transparan</p>
          <p class="metric-lbl">Catatan Bon Digital</p>
        </div>
      </div>
    </section>

    <!-- 2. SEARCH & FILTER CONTROLS -->
    <div class="catalog-controls anim-enter" style="--stagger-index: 1">
      <div class="search-box">
        <svg xmlns="http://www.w3.org/2000/svg" class="search-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>
        </svg>
        <input
          v-model="searchQuery"
          type="search"
          placeholder="Cari tabung gas (3 kg, Bright Gas)..."
          class="search-input"
          aria-label="Cari produk"
        />
        <button
          v-if="searchQuery"
          type="button"
          class="clear-search-btn"
          aria-label="Hapus pencarian"
          @click="searchQuery = ''"
        >
          <AppIcon name="x" size="14" />
        </button>
      </div>

      <div class="filter-chips">
        <button
          v-for="opt in sizeOptions"
          :key="opt.key"
          :class="['filter-chip', { active: sizeFilter === opt.key }]"
          type="button"
          @click="sizeFilter = opt.key as typeof sizeFilter"
        >
          {{ opt.label }}
        </button>
      </div>
    </div>

    <!-- 3. HEADER GRID PRODUK -->
    <div class="katalog-header anim-enter" style="--stagger-index: 2">
      <div>
        <span class="section-subtag">Katalog Pangkalan</span>
        <h2 class="section-heading">Varian Tabung Tersedia</h2>
      </div>
      <p class="katalog-notice">
        Harga grosir dan sisa stok ditampilkan khusus untuk mitra pengecer yang sudah masuk ke akunnya.
      </p>
    </div>

    <!-- 4. EMPTY STATE -->
    <div v-if="catalogProducts.length === 0" class="empty-state-wrapper">
      <EmptyState
        title="Produk Tidak Ditemukan"
        description="Tidak ada tabung gas aktif yang cocok dengan pencarian atau filter Anda."
      >
        <template #actions>
          <BaseButton
            variant="secondary"
            size="sm"
            @click="searchQuery = ''; sizeFilter = 'ALL'"
          >
            Reset Pencarian
          </BaseButton>
        </template>
      </EmptyState>
    </div>

    <!-- 5. PRODUCT GRID -->
    <div v-else class="products-grid">
      <article
        v-for="(prod, pIdx) in catalogProducts"
        :key="prod.id"
        :class="['product-card anim-enter', { 'is-out-of-stock': prod.is_out_of_stock }]"
        :style="{ '--stagger-index': pIdx + 3 }"
      >
        <!-- Gambar + badge -->
        <div class="product-thumb-wrap">
          <img
            v-if="prod.visual.image"
            :src="prod.visual.image"
            :alt="prod.name"
            class="product-img"
            loading="lazy"
            @error="handleImageError($event, prod)"
          />
          <div v-else class="product-img-placeholder" :class="prod.visual.iconBgClass">
            {{ prod.visual.shortLabel }}
          </div>

          <span
            :class="[
              'stock-status-badge',
              {
                'status-empty': prod.is_out_of_stock,
                'status-low': prod.is_low && !prod.is_out_of_stock,
                'status-ready': !prod.is_out_of_stock && !prod.is_low
              }
            ]"
          >
            <span class="status-dot"></span>
            {{ prod.is_out_of_stock ? 'Stok Habis' : prod.is_low ? 'Stok Terbatas' : 'Tersedia' }}
          </span>

          <span class="product-badge" :class="prod.visual.badgeClass">
            {{ prod.visual.category }}
          </span>
        </div>

        <!-- Informasi produk -->
        <div class="product-info">
          <div class="product-title-row">
            <h3 class="product-title">{{ prod.name }}</h3>
            <span class="product-short-pill" :class="prod.visual.iconBgClass">
              {{ prod.visual.shortLabel }}
            </span>
          </div>

          <p class="product-desc">{{ prod.visual.description }}</p>

          <div class="product-price-row">
            <span class="price-val">{{ formatRupiah(prod.price) }}</span>
            <span class="price-unit">/ tabung</span>
          </div>

          <div class="stock-pill-row">
            <span class="stock-label">Stok Tersedia</span>
            <strong :class="['stock-qty', { 'text-danger': prod.is_out_of_stock }]">
              {{ formatQuantity(prod.available_qty) }}
            </strong>
          </div>
          <p class="stock-note">*Stok penuh fisik yang belum dialokasikan untuk order lain.</p>
        </div>

        <!-- Footer: kuantitas + keranjang -->
        <div class="product-card-footer">
          <div v-if="!prod.is_out_of_stock" class="order-controls">
            <div class="qty-control">
              <button
                type="button"
                class="qty-btn"
                :disabled="(quantities[prod.id] || 1) <= 1"
                title="Kurangi"
                aria-label="Kurangi jumlah"
                @click="updateQty(prod.id, -1, prod.available_qty)"
              >
                −
              </button>
              <input
                type="number"
                class="qty-field"
                :value="quantities[prod.id] || 1"
                min="1"
                :max="prod.available_qty"
                readonly
                aria-label="Jumlah tabung"
              />
              <button
                type="button"
                class="qty-btn"
                :disabled="(quantities[prod.id] || 1) >= prod.available_qty"
                title="Tambah"
                aria-label="Tambah jumlah"
                @click="updateQty(prod.id, 1, prod.available_qty)"
              >
                +
              </button>
            </div>

            <BaseButton
              variant="primary"
              size="sm"
              class="add-to-cart-btn"
              @click="handleAddToCart(prod)"
            >
              + Keranjang
            </BaseButton>
          </div>

          <div v-else class="out-of-stock-alert">
            <span class="alert-icon"><AppIcon name="alert-triangle" /></span>
            <span>Stok saat ini kosong. Harap tunggu pasokan agen berikutnya.</span>
          </div>
        </div>
      </article>
    </div>
  </div>
</template>

<style scoped>
/* ==========================================================================
   KATALOG PENGECER -- Selaras dengan katalog landing page
   ========================================================================== */
.retailer-catalog-page {
  display: flex;
  flex-direction: column;
  gap: var(--space-5);
  font-family: var(--font-sans);
}

/* Entrance animation (stagger, mengikuti landing page) */
@keyframes fadeUpSoft {
  from {
    opacity: 0;
    transform: translateY(10px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.anim-enter {
  opacity: 0;
  animation: fadeUpSoft 420ms ease-out forwards;
  animation-delay: calc(var(--stagger-index, 0) * 65ms);
}

/* 1. HERO ---------------------------------------------------------- */
.catalog-hero {
  background: linear-gradient(135deg, #FFFFFF 0%, #ECFDF5 100%);
  border: 1px solid #A7F3D0;
  border-radius: var(--radius-xl);
  padding: var(--space-5);
  box-shadow: 0 1px 3px rgba(5, 150, 105, 0.08);
}

@media (min-width: 768px) {
  .catalog-hero {
    padding: var(--space-6);
  }
}

.hero-badge {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 4px 10px;
  border-radius: var(--radius-full);
  background-color: #ffffff;
  border: 1px solid var(--color-border);
  box-shadow: var(--shadow-xs);
  font-size: var(--font-size-xs);
  font-weight: 600;
  color: #3F3F46;
  margin-bottom: var(--space-3);
}

.ping-wrap {
  position: relative;
  display: flex;
  width: 7px;
  height: 7px;
}

.ping-circle {
  position: absolute;
  inset: 0;
  border-radius: var(--radius-full);
  background-color: #34D399;
  opacity: 0.75;
  animation: ping 1.5s cubic-bezier(0, 0, 0.2, 1) infinite;
}

.ping-dot {
  position: relative;
  width: 7px;
  height: 7px;
  border-radius: var(--radius-full);
  background-color: #10B981;
}

@keyframes ping {
  75%, 100% {
    transform: scale(2);
    opacity: 0;
  }
}

.hero-main {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: var(--space-4);
}

.hero-content {
  flex: 1 1 320px;
}

.hero-title {
  font-size: var(--font-size-2xl);
  font-weight: 800;
  color: #09090B;
  letter-spacing: -0.025em;
  line-height: 1.18;
  margin: 0 0 var(--space-2);
}

@media (min-width: 1024px) {
  .hero-title {
    font-size: 30px;
  }
}

.text-gradient {
  background: linear-gradient(to right, #059669, #0D9488);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
}

.hero-subtitle {
  font-size: var(--font-size-sm);
  color: var(--color-text-muted);
  margin: 0;
  max-width: 620px;
  line-height: 1.55;
}

.hero-subtitle strong {
  color: #047857;
}

.cart-cta {
  display: inline-flex;
  align-items: center;
  gap: var(--space-3);
  padding: 11px 18px;
  background-color: #059669;
  border: 1px solid #047857;
  border-radius: var(--radius-lg);
  box-shadow: 0 4px 12px -3px rgba(5, 150, 105, 0.4);
  color: #ffffff;
  text-decoration: none;
  transition: all var(--transition-fast);
  flex-shrink: 0;
}

.cart-cta:hover {
  background-color: #047857;
  transform: translateY(-1px);
  color: #ffffff;
}

.cart-cta-icon {
  font-size: 20px;
  line-height: 1;
}

.cart-cta-copy {
  display: flex;
  flex-direction: column;
}

.cart-cta-label {
  font-size: 10.5px;
  font-weight: 700;
  color: #A7F3D0;
  text-transform: uppercase;
  letter-spacing: 0.04em;
}

.cart-cta-total {
  font-size: var(--font-size-sm);
  font-weight: 800;
  color: #ffffff;
}

.cart-cta-arrow {
  width: 15px;
  height: 15px;
  color: #ffffff;
}

.hero-metrics {
  margin-top: var(--space-5);
  padding-top: var(--space-3);
  border-top: 1px solid #D1FAE5;
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: var(--space-2);
}

.metric-item {
  min-width: 0;
}

.metric-val {
  font-size: var(--font-size-sm);
  font-weight: 800;
  color: #09090B;
  line-height: 1.2;
}

@media (min-width: 1024px) {
  .metric-val {
    font-size: var(--font-size-md);
  }
}

.metric-lbl {
  font-size: 10px;
  color: var(--color-text-subtle);
  margin-top: 2px;
  line-height: 1.3;
}

/* 2. CONTROLS ------------------------------------------------------ */
.catalog-controls {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
}

@media (min-width: 768px) {
  .catalog-controls {
    flex-direction: row;
    align-items: center;
    justify-content: space-between;
  }
}

.search-box {
  position: relative;
  display: flex;
  align-items: center;
  flex: 1 1 280px;
  max-width: 450px;
}

.search-icon {
  position: absolute;
  left: 14px;
  width: 16px;
  height: 16px;
  color: var(--color-text-subtle);
  pointer-events: none;
}

.search-input {
  width: 100%;
  padding: 10px 38px;
  background-color: var(--color-surface);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-full);
  font-size: var(--font-size-sm);
  outline: none;
  transition: all var(--transition-fast);
}

.search-input:focus {
  border-color: #059669;
  box-shadow: 0 0 0 3px rgba(5, 150, 105, 0.15);
}

.clear-search-btn {
  position: absolute;
  right: 12px;
  width: 22px;
  height: 22px;
  border-radius: var(--radius-full);
  background: var(--color-surface-subtle);
  border: none;
  font-size: 11px;
  color: var(--color-text-muted);
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
}

.filter-chips {
  display: flex;
  gap: var(--space-2);
  overflow-x: auto;
  padding-bottom: 2px;
}

.filter-chip {
  padding: 7px 16px;
  background-color: var(--color-surface);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-full);
  font-size: var(--font-size-xs);
  font-weight: 600;
  color: var(--color-text-muted);
  white-space: nowrap;
  cursor: pointer;
  transition: all var(--transition-fast);
}

.filter-chip:hover {
  border-color: #059669;
  color: #059669;
}

.filter-chip.active {
  background-color: #059669;
  border-color: #059669;
  color: #ffffff;
  box-shadow: 0 1px 3px rgba(5, 150, 105, 0.25);
}

/* 3. HEADER GRID --------------------------------------------------- */
.katalog-header {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
}

@media (min-width: 768px) {
  .katalog-header {
    flex-direction: row;
    align-items: flex-end;
    justify-content: space-between;
  }
}

.section-subtag {
  font-size: var(--font-size-xs);
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  color: #059669;
}

.section-heading {
  font-size: var(--font-size-xl);
  font-weight: 800;
  color: #09090B;
  letter-spacing: -0.02em;
  margin-top: 2px;
}

@media (min-width: 1024px) {
  .section-heading {
    font-size: var(--font-size-2xl);
  }
}

.katalog-notice {
  font-size: var(--font-size-xs);
  color: var(--color-text-subtle);
  max-width: 420px;
  line-height: 1.45;
}

/* 5. PRODUCT GRID -------------------------------------------------- */
.products-grid {
  display: grid;
  grid-template-columns: 1fr;
  gap: var(--space-4);
}

@media (min-width: 640px) {
  .products-grid {
    grid-template-columns: repeat(2, 1fr);
  }
}

@media (min-width: 1024px) {
  .products-grid {
    grid-template-columns: repeat(3, 1fr);
    gap: var(--space-5);
  }
}

.product-card {
  background-color: #ffffff;
  border: 1px solid rgba(228, 228, 231, 0.9);
  border-radius: var(--radius-xl);
  overflow: hidden;
  box-shadow: var(--shadow-xs);
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  transition: transform 180ms ease, box-shadow 180ms ease, border-color 180ms ease;
}

.product-card:hover {
  transform: translateY(-2px);
  border-color: #A7F3D0;
  box-shadow: 0 6px 18px -4px rgba(0, 0, 0, 0.08);
}

.product-card.is-out-of-stock {
  opacity: 0.78;
  background-color: #FAFAFA;
}

.product-card.is-out-of-stock .product-img {
  filter: grayscale(0.7);
}

.product-thumb-wrap {
  position: relative;
  height: 150px;
  width: 100%;
  background-color: #F4F4F5;
  overflow: hidden;
}

@media (min-width: 1024px) {
  .product-thumb-wrap {
    height: 165px;
  }
}

.product-img,
.product-img-placeholder {
  width: 100%;
  height: 100%;
  object-fit: contain;
  transition: transform 250ms ease;
}

.product-card:hover .product-img {
  transform: scale(1.04);
}

.product-img-placeholder {
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: var(--font-size-xl);
  font-weight: 800;
}

.product-badge {
  position: absolute;
  top: 9px;
  right: 9px;
  font-size: 10.5px;
  font-weight: 700;
  padding: 3px 9px;
  border-radius: var(--radius-full);
  backdrop-filter: blur(4px);
}

.badge-emerald {
  background-color: rgba(5, 150, 105, 0.95);
  color: #ffffff;
}

.badge-pink {
  background-color: rgba(219, 39, 119, 0.95);
  color: #ffffff;
}

.badge-rose {
  background-color: rgba(225, 29, 72, 0.95);
  color: #ffffff;
}

.stock-status-badge {
  position: absolute;
  top: 9px;
  left: 9px;
  display: inline-flex;
  align-items: center;
  gap: 5px;
  font-size: 10px;
  font-weight: 700;
  padding: 3px 8px;
  border-radius: var(--radius-full);
  background-color: rgba(255, 255, 255, 0.94);
  box-shadow: var(--shadow-xs);
}

.status-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background-color: currentColor;
}

.status-ready {
  color: #047857;
}

.status-low {
  color: #B45309;
}

.status-empty {
  color: #B91C1C;
}

.product-info {
  padding: var(--space-3) var(--space-4) 4px;
}

.product-title-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-2);
  margin-bottom: 5px;
}

.product-title {
  font-size: var(--font-size-md);
  font-weight: 700;
  color: #09090B;
  line-height: 1.3;
}

@media (min-width: 1024px) {
  .product-title {
    font-size: 17px;
  }
}

.product-short-pill {
  font-size: 10.5px;
  font-weight: 800;
  padding: 2px 6px;
  border-radius: var(--radius-xs);
  white-space: nowrap;
}

.badge-emerald-light {
  background-color: #D1FAE5;
  color: #047857;
}

.badge-pink-light {
  background-color: #FCE7F3;
  color: #BE185D;
}

.badge-rose-light {
  background-color: #FFE4E6;
  color: #BE123C;
}

.product-desc {
  font-size: var(--font-size-xs);
  color: var(--color-text-subtle);
  line-height: 1.45;
  min-height: 32px;
}

.product-price-row {
  display: flex;
  align-items: baseline;
  gap: 4px;
  margin: var(--space-3) 0 var(--space-2);
}

.price-val {
  font-size: 20px;
  font-weight: 800;
  color: #09090B;
  letter-spacing: -0.02em;
}

.price-unit {
  font-size: var(--font-size-xs);
  color: var(--color-text-muted);
}

.stock-pill-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 8px 12px;
  background-color: var(--color-surface-subtle);
  border-radius: var(--radius-md);
}

.stock-label {
  color: var(--color-text-muted);
  font-size: var(--font-size-xs);
}

.stock-qty {
  color: #09090B;
  font-size: var(--font-size-sm);
  font-weight: 700;
}

.stock-qty.text-danger {
  color: var(--color-danger);
}

.stock-note {
  font-size: 10.5px;
  color: var(--color-text-subtle);
  margin: 6px 0 0;
  line-height: 1.3;
}

.product-card-footer {
  padding: var(--space-3) var(--space-4);
  margin-top: var(--space-2);
  border-top: 1px solid #F4F4F5;
}

.order-controls {
  display: flex;
  align-items: center;
  gap: var(--space-3);
}

.qty-control {
  display: flex;
  align-items: center;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  overflow: hidden;
  background-color: var(--color-surface);
  flex-shrink: 0;
}

.qty-btn {
  width: 34px;
  height: 36px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 17px;
  font-weight: 700;
  color: var(--color-text);
  background-color: var(--color-surface-subtle);
  transition: background-color var(--transition-fast);
}

.qty-btn:hover:not(:disabled) {
  background-color: var(--color-primary-100);
}

.qty-btn:disabled {
  opacity: 0.35;
  cursor: not-allowed;
}

.qty-field {
  width: 38px;
  height: 36px;
  border: none;
  text-align: center;
  font-size: var(--font-size-sm);
  font-weight: 700;
  color: var(--color-text);
  background: transparent;
  outline: none;
}

.add-to-cart-btn {
  flex: 1 1 0;
  white-space: nowrap;
}

.out-of-stock-alert {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  padding: 9px 11px;
  background-color: var(--color-danger-bg);
  border-radius: var(--radius-md);
  font-size: var(--font-size-xs);
  color: #991B1B;
  font-weight: 600;
  line-height: 1.3;
}

.alert-icon {
  flex-shrink: 0;
}

.empty-state-wrapper {
  padding: var(--space-8) var(--space-4);
  background-color: var(--color-surface);
  border: 1px dashed var(--color-border);
  border-radius: var(--radius-xl);
}

@media (prefers-reduced-motion: reduce) {
  .anim-enter {
    opacity: 1;
    animation: none;
  }
  .ping-circle {
    animation: none;
  }
  .product-card,
  .product-img,
  .cart-cta {
    transition: none;
  }
}
</style>
