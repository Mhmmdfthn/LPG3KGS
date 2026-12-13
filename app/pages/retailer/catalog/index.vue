<script setup lang="ts">
import { formatRupiah, formatQuantity, formatSizeKg } from '~/composables/useFormatters'
import type { CatalogSizeFilter, CatalogSortBy } from '~/composables/useRetailerPortal'
import type { Product } from '~/types/models'

definePageMeta({
  layout: 'retailer'
})

const { products, loaded: productsLoaded, ensureLoaded, refresh: refreshProducts } = useProducts()
const { cart, addToCart, getProductAvailableQty } = useOrders()
const { currentUser } = useAuth()
const { showSuccess, showError, showWarning } = useNotification()
const { getVisual, handleImageError } = useProductVisuals()
const { loadReviews } = useProductFeedback()
const {
  searchQuery,
  sizeFilter,
  sortBy,
  scrollToCatalogSection,
  resetAndGoCatalog,
} = useRetailerPortal()

// ─── Data Loading & Review Summaries ──────────────────────────────
const isLoading = ref(false)
const loadError = ref('')
const reviewStats = reactive<Record<string, { average: number; total: number }>>({})

async function loadCatalogData(force = false) {
  isLoading.value = true
  loadError.value = ''
  try {
    if (force) {
      await refreshProducts()
    } else {
      await ensureLoaded()
    }
  } catch (err: unknown) {
    loadError.value = err instanceof Error ? err.message : 'Gagal memuat katalog produk dari server.'
  } finally {
    isLoading.value = false
  }
}

await loadCatalogData()

async function fetchReviewSummaries() {
  const active = products.value.filter(p => p.active)
  if (!active.length) return
  // Muat ringkasan ulasan berurutan agar tidak membebani pool koneksi database
  for (const prod of active) {
    try {
      const res = await loadReviews(prod.id)
      reviewStats[prod.id] = {
        average: Number(res.summary.average || 0),
        total: Number(res.summary.total || 0),
      }
    } catch {
      // Abaikan jika ulasan gagal dimuat agar katalog tetap tampil cepat
    }
  }
}

// ─── Hero Banner Carousel (4 Banner + Seamless Infinite Loop) ─────
interface BannerSlide {
  id: string
  src: string
  alt: string
  fallbackBg: string
  fallbackTitle: string
  fallbackSub: string
}

function makeBannerFallback(bgHex: string, title: string, subtitle: string): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1376" height="768" viewBox="0 0 1376 768"><rect width="1376" height="768" fill="${bgHex}"/><text x="50%" y="44%" dominant-baseline="middle" text-anchor="middle" font-family="sans-serif" font-weight="800" font-size="44" fill="#ffffff">${title}</text><text x="50%" y="56%" dominant-baseline="middle" text-anchor="middle" font-family="sans-serif" font-weight="600" font-size="24" fill="#d1fae5">${subtitle}</text></svg>`
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`
}

const BANNER_SLIDES: BannerSlide[] = [
  {
    id: 'banner-1',
    src: '/images/banner/banner-1.jpg',
    alt: 'Promo Resmi Subsidi Tepat — Isi Ulang LPG 3 Kg Cepat, Pas, dan Bergaransi Segel Biru',
    fallbackBg: '#047857',
    fallbackTitle: 'Isi Ulang LPG 3 Kg Bergaransi Segel Biru',
    fallbackSub: 'Pangkalan LPG Berkah Jaya • Jadwal Pasokan Rabu &amp; Sabtu',
  },
  {
    id: 'banner-2',
    src: '/images/banner/banner-2.jpg',
    alt: 'Promo Bright Gas 5,5 Kg — Teknologi Double Spindle Valve Lebih Aman',
    fallbackBg: '#be185d',
    fallbackTitle: 'Bright Gas 5,5 Kg Double Spindle Valve',
    fallbackSub: 'Non-Subsidi Praktis &amp; Aman untuk Mitra Pengecer',
  },
  {
    id: 'banner-3',
    src: '/images/banner/banner-3.jpg',
    alt: 'Promo Keselamatan Dapur — Paket Regulator Pengunci Ganda Anti-Bocor SNI',
    fallbackBg: '#0f294a',
    fallbackTitle: 'Keselamatan Dapur Berstandar SNI',
    fallbackSub: 'Pangkalan LPG Resmi Berkah Jaya',
  },
  {
    id: 'banner-4',
    src: '/images/banner/banner-4.jpg',
    alt: 'Promo Perlengkapan Dapur — Kompor Gas 2 Tungku Api Biru Merata',
    fallbackBg: '#1e293b',
    fallbackTitle: 'Stok Tabung LPG Lengkap &amp; Terjadwal',
    fallbackSub: 'Pesan Mudah Langsung dari Portal Mitra B2B',
  },
]

const trackSlides = computed(() => [
  { ...BANNER_SLIDES[BANNER_SLIDES.length - 1]!, trackKey: 'clone-last' },
  ...BANNER_SLIDES.map(slide => ({ ...slide, trackKey: slide.id })),
  { ...BANNER_SLIDES[0]!, trackKey: 'clone-first' },
])

const sliderTrackRef = ref<HTMLElement | null>(null)
const activeSlideIndex = ref(0)
let heroTrackIndex = 1
let isHeroTransitioning = false
let heroAutoTimer: ReturnType<typeof setInterval> | null = null
let heroFallbackTimer: ReturnType<typeof setTimeout> | null = null
let touchStartX = 0
const HERO_TRANSITION_CSS = 'transform 650ms cubic-bezier(0.22, 1, 0.36, 1)'

function prefersReducedMotion(): boolean {
  return import.meta.client && window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

function handleBannerError(event: Event, slide: BannerSlide) {
  const target = event.target as HTMLImageElement | null
  if (!target || target.dataset.fallbackApplied) return
  target.dataset.fallbackApplied = 'true'
  target.src = makeBannerFallback(slide.fallbackBg, slide.fallbackTitle, slide.fallbackSub)
}

function syncActiveDot() {
  const total = BANNER_SLIDES.length
  activeSlideIndex.value = ((heroTrackIndex - 1) % total + total) % total
}

function applyTrackPosition(withTransition: boolean) {
  const track = sliderTrackRef.value
  if (!track) return
  track.style.transition = withTransition && !prefersReducedMotion() ? HERO_TRANSITION_CSS : 'none'
  track.style.transform = `translateX(-${heroTrackIndex * 100}%)`
  if (!withTransition) {
    void track.offsetWidth
  }
}

function finalizeHeroBoundarySnap() {
  if (heroFallbackTimer) {
    clearTimeout(heroFallbackTimer)
    heroFallbackTimer = null
  }
  const total = BANNER_SLIDES.length
  if (heroTrackIndex >= total + 1) {
    heroTrackIndex = 1
    applyTrackPosition(false)
  } else if (heroTrackIndex <= 0) {
    heroTrackIndex = total
    applyTrackPosition(false)
  }
  syncActiveDot()
  isHeroTransitioning = false
}

function moveHeroSlide(step: number) {
  if (!sliderTrackRef.value || isHeroTransitioning) return
  isHeroTransitioning = true
  heroTrackIndex += step
  syncActiveDot()

  if (prefersReducedMotion()) {
    applyTrackPosition(false)
    finalizeHeroBoundarySnap()
    return
  }

  applyTrackPosition(true)
  if (heroFallbackTimer) clearTimeout(heroFallbackTimer)
  heroFallbackTimer = setTimeout(finalizeHeroBoundarySnap, 700)
}

function goToHeroSlide(index: number) {
  const targetTrack = index + 1
  if (!sliderTrackRef.value || isHeroTransitioning || targetTrack === heroTrackIndex) return
  isHeroTransitioning = true
  heroTrackIndex = targetTrack
  syncActiveDot()

  if (prefersReducedMotion()) {
    applyTrackPosition(false)
    finalizeHeroBoundarySnap()
    return
  }

  applyTrackPosition(true)
  if (heroFallbackTimer) clearTimeout(heroFallbackTimer)
  heroFallbackTimer = setTimeout(finalizeHeroBoundarySnap, 700)
}

function handleTrackTransitionEnd(event: TransitionEvent) {
  if (event.target !== sliderTrackRef.value || event.propertyName !== 'transform') return
  finalizeHeroBoundarySnap()
}

function startHeroAutoSlide() {
  pauseHeroAutoSlide()
  if (!import.meta.client) return
  heroAutoTimer = setInterval(() => {
    if (!document.hidden) {
      moveHeroSlide(1)
    }
  }, 4500)
}

function pauseHeroAutoSlide() {
  if (heroAutoTimer) {
    clearInterval(heroAutoTimer)
    heroAutoTimer = null
  }
}

function handleVisibilityChange() {
  if (document.hidden) {
    pauseHeroAutoSlide()
  } else {
    finalizeHeroBoundarySnap()
    startHeroAutoSlide()
  }
}

function handleTouchStart(event: TouchEvent) {
  touchStartX = event.changedTouches[0]?.screenX ?? 0
  pauseHeroAutoSlide()
}

function handleTouchEnd(event: TouchEvent) {
  const touchEndX = event.changedTouches[0]?.screenX ?? 0
  const diff = touchStartX - touchEndX
  if (Math.abs(diff) > 40) {
    moveHeroSlide(diff > 0 ? 1 : -1)
  }
  startHeroAutoSlide()
}

onMounted(() => {
  if (import.meta.client) {
    heroTrackIndex = 1
    applyTrackPosition(false)
    syncActiveDot()
    startHeroAutoSlide()
    document.addEventListener('visibilitychange', handleVisibilityChange)
    fetchReviewSummaries().catch(() => {})
  }
})

onUnmounted(() => {
  pauseHeroAutoSlide()
  if (heroFallbackTimer) {
    clearTimeout(heroFallbackTimer)
    heroFallbackTimer = null
  }
  if (import.meta.client) {
    document.removeEventListener('visibilitychange', handleVisibilityChange)
  }
})

// ─── Produk Terlaris & Katalog Produk ─────────────────────────────
const sizeOptions: Array<{ key: CatalogSizeFilter; label: string }> = [
  { key: 'ALL', label: 'Semua Produk' },
  { key: '3', label: '3 kg (Melon)' },
  { key: '5.5', label: '5,5 kg' },
  { key: '12', label: '12 kg' },
  { key: 'aksesoris', label: 'Aksesoris' },
]

const enrichedActiveProducts = computed(() => {
  return products.value
    .filter(p => p.active)
    .map(p => {
      const available = getProductAvailableQty(p.id)
      const visual = getVisual(p.size_kg, p.name, p.image_url)
      return {
        ...p,
        visual,
        is_accessory: p.size_kg === null,
        available_qty: available,
        is_out_of_stock: available <= 0,
        is_low: available > 0 && available < p.minimum_stock,
      }
    })
})

const topProducts = computed(() => {
  return [...enrichedActiveProducts.value]
    .sort((a, b) => {
      const revDiff = (reviewStats[b.id]?.total ?? 0) - (reviewStats[a.id]?.total ?? 0)
      if (revDiff !== 0) return revDiff
      const stockDiff = b.available_qty - a.available_qty
      if (stockDiff !== 0) return stockDiff
      return Number(a.size_kg ?? Infinity) - Number(b.size_kg ?? Infinity)
    })
    .slice(0, 8)
})

const topTrackRef = ref<HTMLElement | null>(null)
function scrollTopProducts(offset: number) {
  topTrackRef.value?.scrollBy({ left: offset, behavior: 'smooth' })
}

function getTopOverlayLabel(productId: string, availableQty: number): string {
  const stat = reviewStats[productId]
  if (stat && stat.total > 0) {
    return `★ ${stat.average.toFixed(1)} (${stat.total}) • Stok ${availableQty}`
  }
  return `Stok ${formatQuantity(availableQty)}`
}

const catalogProducts = computed(() => {
  const q = searchQuery.value.trim().toLowerCase()
  const filtered = enrichedActiveProducts.value.filter(p => {
    if (sizeFilter.value === 'aksesoris' && p.size_kg !== null) return false
    if (sizeFilter.value !== 'ALL' && sizeFilter.value !== 'aksesoris' && String(Number(p.size_kg)) !== sizeFilter.value) {
      return false
    }
    if (q) {
      return (
        p.name.toLowerCase().includes(q) ||
        (p.size_kg === null ? 'aksesoris' : `${Number(p.size_kg)} kg`).includes(q) ||
        p.visual.category.toLowerCase().includes(q)
      )
    }
    return true
  })

  if (sortBy.value === 'stock-desc') {
    return [...filtered].sort((a, b) => b.available_qty - a.available_qty)
  }
  if (sortBy.value === 'price-asc') {
    return [...filtered].sort((a, b) => a.price - b.price)
  }
  if (sortBy.value === 'price-desc') {
    return [...filtered].sort((a, b) => b.price - a.price)
  }
  return [...filtered].sort((a, b) => Number(a.size_kg ?? Infinity) - Number(b.size_kg ?? Infinity))
})

// ─── Cart Quantity Controls ───────────────────────────────────────
const quantities = reactive<Record<string, number>>({})

watchEffect(() => {
  products.value.forEach(p => {
    if (!quantities[p.id]) {
      quantities[p.id] = 1
    }
  })
})

function getCartQtyForProduct(productId: string): number {
  return cart.value.find(c => c.product_id === productId)?.quantity ?? 0
}

function updateQty(productId: string, delta: number, maxAvailable: number) {
  const current = quantities[productId] || 1
  quantities[productId] = Math.max(1, Math.min(maxAvailable, current + delta))
}

async function handleAddToCart(product: Product & { available_qty: number }) {
  if (currentUser.value && currentUser.value.role !== 'pengecer') {
    showWarning('Akun internal tidak membuat pesanan pengecer. Masuk sebagai Pengecer untuk memesan.')
    return
  }
  const qty = quantities[product.id] || 1
  try {
    await addToCart(product, qty)
    showSuccess(
      `${qty} ${product.size_kg === null ? 'unit' : 'tabung'} ${product.name} berhasil ditambahkan ke keranjang.`,
      'Ditambahkan ke Keranjang'
    )
    quantities[product.id] = 1
  } catch (e: unknown) {
    showError(e instanceof Error ? e.message : 'Gagal menambahkan ke keranjang.')
  }
}

function handleViewAllClick() {
  sizeFilter.value = 'ALL'
  searchQuery.value = ''
  scrollToCatalogSection()
}
</script>

<template>
  <div class="catalog-portal-page">
    <!-- SECTION 0: HERO BANNER UTAMA FULL-WIDTH (4 SLIDE SEAMLESS CAROUSEL) -->
    <section aria-label="Banner Informasi Pangkalan LPG Berkah Jaya" class="hero-banner-card">
      <div
        id="hero-carousel"
        class="hero-carousel"
        @mouseenter="pauseHeroAutoSlide"
        @mouseleave="startHeroAutoSlide"
        @touchstart.passive="handleTouchStart"
        @touchend.passive="handleTouchEnd"
      >
        <div
          ref="sliderTrackRef"
          class="hero-slider-track"
          @transitionend="handleTrackTransitionEnd"
        >
          <div
            v-for="slide in trackSlides"
            :key="slide.trackKey"
            class="hero-slide"
            :style="{ backgroundColor: slide.fallbackBg }"
            role="button"
            tabindex="0"
            :aria-label="`${slide.alt} — Lihat katalog produk`"
            @click="scrollToCatalogSection"
            @keydown.enter="scrollToCatalogSection"
          >
            <img
              :src="slide.src"
              :srcset="`${slide.src.replace('.jpg', '-768.jpg')} 768w, ${slide.src} 1376w`"
              sizes="100vw"
              alt=""
              aria-hidden="true"
              class="hero-slide-ambient"
              width="1376"
              height="768"
              loading="lazy"
              decoding="async"
            />
            <img
              :src="slide.src"
              :srcset="`${slide.src.replace('.jpg', '-768.jpg')} 768w, ${slide.src} 1376w`"
              sizes="100vw"
              :alt="slide.alt"
              class="hero-slide-img"
              width="1376"
              height="768"
              :loading="slide.id === 'banner-1' ? 'eager' : 'lazy'"
              :fetchpriority="slide.id === 'banner-1' ? 'high' : 'low'"
              decoding="async"
              @error="handleBannerError($event, slide)"
            />
          </div>
        </div>

        <!-- Panah Kiri -->
        <button
          type="button"
          class="carousel-arrow carousel-arrow-prev"
          aria-label="Banner sebelumnya"
          @click.stop="moveHeroSlide(-1)"
        >
          <AppIcon name="chevron-left" size="20" />
        </button>

        <!-- Panah Kanan -->
        <button
          type="button"
          class="carousel-arrow carousel-arrow-next"
          aria-label="Banner berikutnya"
          @click.stop="moveHeroSlide(1)"
        >
          <AppIcon name="chevron-right" size="20" />
        </button>

        <!-- Dot Indikator -->
        <div class="carousel-dots" role="tablist" aria-label="Pilih slide banner">
          <button
            v-for="(slide, idx) in BANNER_SLIDES"
            :key="slide.id"
            type="button"
            role="tab"
            :aria-selected="activeSlideIndex === idx"
            :aria-label="`Tampilkan banner ${idx + 1}`"
            :class="['hero-dot', { 'is-active': activeSlideIndex === idx }]"
            @click.stop="goToHeroSlide(idx)"
          />
        </div>
      </div>
    </section>

    <!-- LOADING & ERROR STATES GLOBAL -->
    <div v-if="isLoading && !productsLoaded" class="loading-panel">
      <LoadingSkeleton type="rect" height="190px" />
      <div class="skeleton-grid">
        <LoadingSkeleton v-for="n in 5" :key="n" type="rect" height="270px" />
      </div>
    </div>

    <ErrorState
      v-else-if="loadError && !products.length"
      title="Gagal Memuat Katalog"
      :message="loadError"
      @retry="loadCatalogData(true)"
    />

    <template v-else>
      <!-- SECTION 1: PRODUK TERLARIS (SHOPEE TOP PRODUCTS STRIP) -->
      <section v-if="topProducts.length > 0" class="top-products-section" aria-labelledby="top-products-heading">
        <div class="top-section-header">
          <div class="top-title-group">
            <h2 id="top-products-heading" class="top-title">PRODUK TERLARIS</h2>
            <span class="top-subtitle">&bull; Varian unggulan pangkalan siap dipesan</span>
          </div>

          <button type="button" class="view-all-btn" @click="handleViewAllClick">
            <span>Lihat Semua</span>
            <AppIcon name="chevron-right" size="16" />
          </button>
        </div>

        <div class="top-carousel-wrap">
          <button
            v-if="topProducts.length > 4"
            type="button"
            class="top-scroll-btn"
            aria-label="Geser produk terlaris ke kanan"
            @click="scrollTopProducts(260)"
          >
            <AppIcon name="chevron-right" size="18" />
          </button>

          <div
            ref="topTrackRef"
            :class="['top-products-track', { 'is-compact-desktop': topProducts.length <= 4 }]"
          >
            <NuxtLink
              v-for="prod in topProducts"
              :key="prod.id"
              :to="`/retailer/catalog/${prod.id}`"
              class="top-product-card"
            >
              <div class="top-thumb-box">
                <img
                  v-if="prod.visual.image"
                  :src="prod.visual.image"
                  :alt="prod.name"
                  class="top-thumb-img"
                  loading="lazy"
                  @error="handleImageError($event, prod)"
                />
                <div v-else class="top-thumb-placeholder" :class="prod.visual.iconBgClass">
                  {{ prod.visual.shortLabel }}
                </div>

                <!-- Pita TOP ala Shopee -->
                <span class="shopee-top-ribbon">TOP</span>

                <!-- Bar gelap transparan di bawah foto -->
                <div class="top-stats-bar">
                  {{ getTopOverlayLabel(prod.id, prod.available_qty) }}
                </div>
              </div>

              <h3 class="top-product-name">{{ prod.name }}</h3>
              <p class="top-product-price">
                {{ formatRupiah(prod.price) }}
                <span class="top-product-unit">/ {{ prod.is_accessory ? 'unit' : 'tabung' }}</span>
              </p>
            </NuxtLink>
          </div>
        </div>
      </section>

      <!-- SECTION 2: KATALOG PRODUK (FULL-WIDTH RESPONSIVE 2 / 3 / 5 KOLOM) -->
      <section id="catalog-section" class="catalog-section" aria-labelledby="catalog-heading">
        <!-- Toolbar Judul, Filter Kategori & Urutkan -->
        <div class="catalog-toolbar-card">
          <div class="catalog-title-col">
            <div class="catalog-eyebrow-row">
              <span class="catalog-eyebrow">Katalog Pangkalan</span>
              <span class="catalog-eyebrow-note">&bull; Stok penuh siap dipesan</span>
            </div>
            <h1 id="catalog-heading" class="catalog-heading">Produk Tersedia</h1>
          </div>

          <div class="catalog-filter-col">
            <div class="filter-pills" role="group" aria-label="Filter kategori produk">
              <button
                v-for="opt in sizeOptions"
                :key="opt.key"
                type="button"
                :class="['filter-pill', { 'is-active': sizeFilter === opt.key }]"
                @click="sizeFilter = opt.key"
              >
                {{ opt.label }}
              </button>
            </div>

            <div class="sort-wrap">
              <label for="catalog-sort-select" class="sr-only">Urutkan produk</label>
              <select
                id="catalog-sort-select"
                v-model="sortBy"
                class="sort-select"
                aria-label="Urutkan produk"
              >
                <option value="default">Urutkan: Terkait</option>
                <option value="stock-desc">Stok Terbanyak</option>
                <option value="price-asc">Harga Terendah</option>
                <option value="price-desc">Harga Tertinggi</option>
              </select>
            </div>
          </div>
        </div>

        <!-- Empty State -->
        <div v-if="catalogProducts.length === 0" class="empty-catalog-card">
          <EmptyState
            title="Produk Tidak Ditemukan"
            description="Tidak ada produk aktif yang cocok dengan kata kunci atau filter kategori Anda."
            icon="search"
          >
            <template #actions>
              <BaseButton variant="primary" size="sm" @click="resetAndGoCatalog">
                Tampilkan Semua Produk
              </BaseButton>
            </template>
          </EmptyState>
        </div>

        <!-- Grid Produk Responsif (2 mobile, 3 tablet, 5 desktop) -->
        <div v-else class="catalog-grid">
          <article
            v-for="prod in catalogProducts"
            :key="prod.id"
            :class="['product-card', { 'is-out-of-stock': prod.is_out_of_stock }]"
          >
            <div class="card-top">
              <!-- Foto Rasio Persegi -->
              <NuxtLink
                :to="`/retailer/catalog/${prod.id}`"
                class="card-thumb-link"
                :aria-label="`Lihat detail ${prod.name}`"
              >
                <img
                  v-if="prod.visual.image"
                  :src="prod.visual.image"
                  :alt="prod.name"
                  class="card-thumb-img"
                  loading="lazy"
                  @error="handleImageError($event, prod)"
                />
                <div v-else class="card-thumb-placeholder" :class="prod.visual.iconBgClass">
                  {{ prod.visual.shortLabel }}
                </div>

                <!-- Badge Status Stok (Kiri Atas) -->
                <span
                  :class="[
                    'stock-badge',
                    prod.is_out_of_stock
                      ? 'is-empty'
                      : prod.is_low
                        ? 'is-low'
                        : 'is-ready'
                  ]"
                >
                  <span class="stock-dot" aria-hidden="true" />
                  <span>{{ prod.is_out_of_stock ? 'Stok Habis' : prod.is_low ? 'Stok Terbatas' : 'Tersedia' }}</span>
                </span>

                <!-- Badge Jenis Subsidi / Non-Subsidi (Kanan Atas) -->
                <span class="type-badge" :class="prod.visual.badgeClass">
                  {{ prod.visual.category }}
                </span>

                <!-- Label B2B di Kiri Bawah Foto -->
                <span class="b2b-promo-tag">Harga Grosir Mitra</span>
              </NuxtLink>

              <!-- Info Produk -->
              <div class="card-info">
                <h2 class="card-title">
                  <NuxtLink :to="`/retailer/catalog/${prod.id}`">{{ prod.name }}</NuxtLink>
                </h2>

                <div class="card-price-row">
                  <strong class="card-price">{{ formatRupiah(prod.price) }}</strong>
                  <span class="card-price-unit">/ {{ prod.is_accessory ? 'unit' : 'tabung' }}</span>
                </div>

                <div class="card-meta-row">
                  <span class="min-order-pill">Min. 1 {{ prod.is_accessory ? 'unit' : 'tbg' }}</span>
                  <span class="size-tag">{{ prod.is_accessory ? 'Aksesoris' : formatSizeKg(prod.size_kg) }}</span>
                </div>

                <div class="card-stock-row">
                  <span class="stock-lbl">Stok Tersedia:</span>
                  <strong
                    :class="[
                      'stock-val',
                      { 'is-low': prod.is_low && !prod.is_out_of_stock, 'is-empty': prod.is_out_of_stock }
                    ]"
                  >
                    {{ formatQuantity(prod.available_qty, prod.is_accessory ? 'unit' : 'tabung') }}
                  </strong>
                </div>
              </div>
            </div>

            <!-- Footer Kontrol Jumlah & Tombol Tambah -->
            <div class="card-footer">
              <NuxtLink :to="`/retailer/catalog/${prod.id}`" class="detail-link-btn">
                <span>Lihat Detail Produk</span>
                <AppIcon name="arrow-right" size="14" />
              </NuxtLink>
              <!-- Legacy ordering controls are intentionally removed from the catalog card.
              <template v-if="!prod.is_out_of_stock">
                <div class="qty-stepper" aria-label="Pilih jumlah barang">
                  <button
                    type="button"
                    class="qty-step-btn"
                    :disabled="(quantities[prod.id] || 1) <= 1"
                    aria-label="Kurangi jumlah"
                    @click="updateQty(prod.id, -1, prod.available_qty)"
                  >
                    −
                  </button>
                  <input
                    type="number"
                    class="qty-step-input"
                    :value="quantities[prod.id] || 1"
                    min="1"
                    :max="prod.available_qty"
                    readonly
                    aria-label="Jumlah barang"
                  />
                  <button
                    type="button"
                    class="qty-step-btn"
                    :disabled="(quantities[prod.id] || 1) >= prod.available_qty"
                    aria-label="Tambah jumlah"
                    @click="updateQty(prod.id, 1, prod.available_qty)"
                  >
                    +
                  </button>
                </div>

                <button
                  type="button"
                  :class="['add-cart-btn', { 'in-cart': getCartQtyForProduct(prod.id) > 0 }]"
                  @click="handleAddToCart(prod)"
                >
                  <AppIcon name="plus" size="14" />
                  <span>
                    {{
                      getCartQtyForProduct(prod.id) > 0
                        ? `Di Keranjang (${getCartQtyForProduct(prod.id)})`
                        : 'Tambah ke Keranjang'
                    }}
                  </span>
                </button>
              </template> -->

              <div v-if="prod.is_out_of_stock" class="out-of-stock-note">
                <AppIcon name="alert-triangle" size="14" />
                <span>Stok kosong, tunggu pasokan</span>
              </div>

            </div>
          </article>
        </div>
      </section>
    </template>
  </div>
</template>

<style scoped>
.catalog-portal-page {
  display: flex;
  flex-direction: column;
  gap: 18px;
}

@media (min-width: 640px) {
  .catalog-portal-page {
    gap: 22px;
  }
}

/* ==========================================================================
   0. HERO BANNER FULL-WIDTH + SEAMLESS INFINITE CAROUSEL
   ========================================================================== */
.hero-banner-card {
  background-color: var(--color-surface);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-xl);
  padding: 8px;
  box-shadow: var(--shadow-xs);
}

@media (min-width: 640px) {
  .hero-banner-card {
    padding: 10px;
  }
}

.hero-carousel {
  position: relative;
  width: 100%;
  aspect-ratio: 16 / 9;
  max-height: 460px;
  border-radius: var(--radius-lg);
  overflow: hidden;
  background-color: var(--color-primary-800);
  user-select: none;
}

.hero-slider-track {
  display: flex;
  width: 100%;
  height: 100%;
  will-change: transform;
  /* Posisi awal slide pertama agar render server tidak menampilkan slide terakhir. */
  transform: translateX(-100%);
}

.hero-slide {
  width: 100%;
  height: 100%;
  flex-shrink: 0;
  cursor: pointer;
  position: relative;
  overflow: hidden;
  display: flex;
  align-items: center;
  justify-content: center;
}

.hero-slide:focus-visible {
  outline: 2px solid var(--color-primary-400);
  outline-offset: -2px;
}

.hero-slide-ambient {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
  filter: blur(26px) brightness(0.86) saturate(1.1);
  transform: scale(1.12);
  pointer-events: none;
}

.hero-slide-img {
  position: relative;
  z-index: 1;
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: center;
  display: block;
}

@media (min-width: 900px) {
  .hero-slide-img {
    object-fit: contain;
    -webkit-mask-image: linear-gradient(90deg, transparent 0%, #000 5%, #000 95%, transparent 100%);
    mask-image: linear-gradient(90deg, transparent 0%, #000 5%, #000 95%, transparent 100%);
  }
}

.carousel-arrow {
  position: absolute;
  top: 50%;
  transform: translateY(-50%);
  width: 36px;
  height: 52px;
  background-color: rgba(9, 9, 11, 0.42);
  color: #FFFFFF;
  display: flex;
  align-items: center;
  justify-content: center;
  opacity: 0;
  transition: opacity 0.2s ease, background-color 0.2s ease;
  z-index: 3;
}

.hero-carousel:hover .carousel-arrow,
.carousel-arrow:focus-visible {
  opacity: 1;
}

@media (hover: none) {
  .carousel-arrow {
    opacity: 0.78;
    width: 30px;
    height: 42px;
  }
}

.carousel-arrow:hover {
  background-color: rgba(9, 9, 11, 0.7);
}

.carousel-arrow-prev {
  left: 0;
  border-radius: 0 var(--radius-md) var(--radius-md) 0;
}

.carousel-arrow-next {
  right: 0;
  border-radius: var(--radius-md) 0 0 var(--radius-md);
}

.carousel-dots {
  position: absolute;
  bottom: 10px;
  left: 0;
  right: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  z-index: 3;
}

.hero-dot {
  width: 8px;
  height: 8px;
  border-radius: var(--radius-full);
  background-color: rgba(255, 255, 255, 0.62);
  transition: all 0.25s ease;
}

.hero-dot:hover {
  background-color: #FFFFFF;
}

.hero-dot.is-active {
  width: 22px;
  background-color: var(--color-primary-400);
  box-shadow: 0 0 0 2px rgba(255, 255, 255, 0.9);
}

/* Loading skeleton layout */
.loading-panel {
  display: flex;
  flex-direction: column;
  gap: var(--space-5);
}

.skeleton-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--space-3);
}

@media (min-width: 640px) {
  .skeleton-grid {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
}

@media (min-width: 1024px) {
  .skeleton-grid {
    grid-template-columns: repeat(5, minmax(0, 1fr));
  }
}

/* ==========================================================================
   1. SECTION PRODUK TERLARIS (SHOPEE TOP PRODUCTS)
   ========================================================================== */
.top-products-section {
  background-color: var(--color-surface);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-xl);
  box-shadow: var(--shadow-xs);
  overflow: hidden;
}

.top-section-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-3);
  padding: 14px 16px;
  border-bottom: 1px solid var(--color-surface-subtle);
}

@media (min-width: 640px) {
  .top-section-header {
    padding: 14px 20px;
  }
}

.top-title-group {
  display: flex;
  align-items: baseline;
  flex-wrap: wrap;
  gap: 8px;
}

.top-title {
  font-size: 14px;
  font-weight: 800;
  color: var(--color-primary-700);
  letter-spacing: 0.03em;
  text-transform: uppercase;
}

@media (min-width: 640px) {
  .top-title {
    font-size: 16px;
  }
}

.top-subtitle {
  display: none;
  font-size: 12px;
  color: var(--color-text-subtle);
}

@media (min-width: 640px) {
  .top-subtitle {
    display: inline;
  }
}

.view-all-btn {
  display: inline-flex;
  align-items: center;
  gap: 2px;
  font-size: 12.5px;
  font-weight: 600;
  color: var(--color-primary-600);
  white-space: nowrap;
  transition: color var(--transition-fast);
}

.view-all-btn:hover {
  color: var(--color-primary-700);
}

.top-carousel-wrap {
  position: relative;
  padding: 14px;
}

@media (min-width: 640px) {
  .top-carousel-wrap {
    padding: 18px 20px;
  }
}

.top-scroll-btn {
  display: none;
}

@media (min-width: 1024px) {
  .top-scroll-btn {
    position: absolute;
    right: 10px;
    top: 50%;
    transform: translateY(-50%);
    width: 36px;
    height: 36px;
    border-radius: var(--radius-full);
    background-color: var(--color-surface);
    border: 1px solid var(--color-border);
    box-shadow: var(--shadow-md);
    color: var(--color-text-muted);
    display: flex;
    align-items: center;
    justify-content: center;
    z-index: 3;
    transition: color var(--transition-fast), transform var(--transition-fast);
  }

  .top-scroll-btn:hover {
    color: var(--color-primary-600);
    transform: translateY(-50%) scale(1.06);
  }
}

.top-products-track {
  display: grid;
  grid-auto-flow: column;
  grid-auto-columns: 46%;
  gap: 12px;
  overflow-x: auto;
  scroll-behavior: smooth;
  scrollbar-width: none;
}

.top-products-track::-webkit-scrollbar {
  display: none;
}

@media (min-width: 640px) {
  .top-products-track {
    grid-auto-columns: 31%;
    gap: 14px;
  }
}

@media (min-width: 1024px) {
  .top-products-track {
    grid-auto-columns: calc((100% - 4 * 16px) / 5);
    gap: 16px;
  }

  .top-products-track.is-compact-desktop {
    grid-auto-flow: row;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    grid-auto-columns: auto;
  }
}

.top-product-card {
  display: flex;
  flex-direction: column;
  text-decoration: none;
  color: inherit;
}

.top-thumb-box {
  position: relative;
  aspect-ratio: 1 / 1;
  border-radius: var(--radius-md);
  overflow: hidden;
  border: 1px solid var(--color-border);
  background-color: var(--color-surface-subtle);
}

.top-thumb-img,
.top-thumb-placeholder {
  width: 100%;
  height: 100%;
  object-fit: cover;
  transition: transform 0.28s ease;
}

.top-thumb-placeholder {
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 20px;
  font-weight: 800;
}

.top-product-card:hover .top-thumb-img {
  transform: scale(1.04);
}

/* Pita TOP ala Shopee */
.shopee-top-ribbon {
  position: absolute;
  top: 0;
  left: 0;
  padding: 4px 10px 8px;
  background: linear-gradient(180deg, var(--color-primary-600) 0%, var(--color-primary-700) 100%);
  color: #FFFFFF;
  font-size: 10.5px;
  font-weight: 800;
  letter-spacing: 0.04em;
  clip-path: polygon(0 0, 100% 0, 100% 82%, 50% 100%, 0 82%);
  box-shadow: var(--shadow-xs);
}

/* Bar gelap transparan di bawah foto */
.top-stats-bar {
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  padding: 5px 8px;
  background-color: rgba(9, 9, 11, 0.72);
  backdrop-filter: blur(2px);
  color: #FFFFFF;
  font-size: 11px;
  font-weight: 600;
  text-align: center;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.top-product-name {
  margin-top: 8px;
  font-size: 13px;
  font-weight: 600;
  color: var(--color-text);
  line-height: 1.35;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.top-product-card:hover .top-product-name {
  color: var(--color-primary-700);
}

.top-product-price {
  margin-top: 3px;
  font-size: 13.5px;
  font-weight: 800;
  color: var(--color-primary-700);
}

.top-product-unit {
  font-size: 11px;
  font-weight: 500;
  color: var(--color-text-subtle);
}

/* ==========================================================================
   2. SECTION KATALOG PRODUK
   ========================================================================== */
.catalog-section {
  display: flex;
  flex-direction: column;
  gap: 14px;
  scroll-margin-top: 120px;
}

.catalog-toolbar-card {
  background-color: var(--color-surface);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-xl);
  padding: 14px 16px;
  box-shadow: var(--shadow-xs);
  display: flex;
  flex-direction: column;
  gap: 12px;
}

@media (min-width: 768px) {
  .catalog-toolbar-card {
    flex-direction: row;
    align-items: center;
    justify-content: space-between;
    padding: 16px 20px;
  }
}

.catalog-eyebrow-row {
  display: flex;
  align-items: center;
  gap: 6px;
}

.catalog-eyebrow {
  font-size: 11px;
  font-weight: 800;
  text-transform: uppercase;
  letter-spacing: 0.06em;
  color: var(--color-primary-600);
}

.catalog-eyebrow-note {
  font-size: 11.5px;
  color: var(--color-text-subtle);
}

.catalog-heading {
  font-size: 18px;
  font-weight: 800;
  color: var(--color-text);
  letter-spacing: -0.02em;
  margin-top: 2px;
}

.catalog-filter-col {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
}

.filter-pills {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.filter-pill {
  padding: 7px 12px;
  border-radius: var(--radius-md);
  font-size: 12px;
  font-weight: 600;
  background-color: var(--color-surface-subtle);
  color: var(--color-text-muted);
  transition: all var(--transition-fast);
}

.filter-pill:hover {
  background-color: var(--color-border);
  color: var(--color-text);
}

.filter-pill.is-active {
  background-color: var(--color-primary-600);
  color: #FFFFFF;
}

.sort-select {
  height: 34px;
  padding: 0 10px;
  border-radius: var(--radius-md);
  border: 1px solid var(--color-border);
  background-color: var(--color-surface);
  font-size: 12px;
  font-weight: 600;
  color: var(--color-text);
  cursor: pointer;
}

.sort-select:focus {
  outline: none;
  border-color: var(--color-primary-600);
}

.empty-catalog-card {
  background-color: var(--color-surface);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-xl);
  padding: var(--space-4);
}

/* Grid Produk: 2 kolom mobile, 3 kolom tablet, 5 kolom desktop */
.catalog-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
}

@media (min-width: 640px) {
  .catalog-grid {
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 14px;
  }
}

@media (min-width: 1024px) {
  .catalog-grid {
    grid-template-columns: repeat(5, minmax(0, 1fr));
    gap: 14px;
  }
}

.product-card {
  background-color: var(--color-surface);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-xl);
  box-shadow: var(--shadow-xs);
  overflow: hidden;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  transition: border-color var(--transition-fast), box-shadow var(--transition-fast), transform var(--transition-fast);
}

.product-card:hover {
  border-color: var(--color-primary-500);
  box-shadow: var(--shadow-md);
  transform: translateY(-2px);
}

.product-card.is-out-of-stock {
  opacity: 0.8;
  background-color: #FAFAFA;
}

.product-card.is-out-of-stock .card-thumb-img {
  filter: grayscale(0.65);
}

.card-thumb-link {
  position: relative;
  display: block;
  aspect-ratio: 1 / 1;
  background-color: var(--color-surface-subtle);
  overflow: hidden;
}

.card-thumb-img,
.card-thumb-placeholder {
  width: 100%;
  height: 100%;
  object-fit: cover;
  transition: transform 0.3s ease;
}

.product-card:hover .card-thumb-img {
  transform: scale(1.04);
}

.card-thumb-placeholder {
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 20px;
  font-weight: 800;
}

.stock-badge {
  position: absolute;
  top: 8px;
  left: 8px;
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-size: 10px;
  font-weight: 700;
  padding: 3px 7px;
  border-radius: var(--radius-full);
  border: 1px solid transparent;
  box-shadow: var(--shadow-xs);
}

.stock-dot {
  width: 6px;
  height: 6px;
  border-radius: var(--radius-full);
  background-color: currentColor;
}

.stock-badge.is-ready {
  background-color: #ECFDF5;
  color: #065F46;
  border-color: #A7F3D0;
}

.stock-badge.is-low {
  background-color: #FEF3C7;
  color: #92400E;
  border-color: #FDE68A;
}

.stock-badge.is-empty {
  background-color: #FEE2E2;
  color: #991B1B;
  border-color: #FECACA;
}

.type-badge {
  position: absolute;
  top: 8px;
  right: 8px;
  font-size: 10px;
  font-weight: 700;
  padding: 3px 8px;
  border-radius: var(--radius-full);
  box-shadow: var(--shadow-xs);
}

.type-badge.badge-emerald {
  background-color: var(--color-primary-600);
  color: #FFFFFF;
  border: none;
}

.type-badge.badge-pink {
  background-color: var(--color-bright-pink);
  color: #FFFFFF;
  border: none;
}

.type-badge.badge-rose {
  background-color: var(--color-bright-rose);
  color: #FFFFFF;
  border: none;
}

.b2b-promo-tag {
  position: absolute;
  bottom: 8px;
  left: 8px;
  background-color: rgba(255, 255, 255, 0.95);
  border: 1px solid var(--color-primary-200);
  color: var(--color-primary-700);
  font-size: 10px;
  font-weight: 700;
  padding: 2px 6px;
  border-radius: var(--radius-xs);
}

.card-info {
  padding: 10px 11px 8px;
}

@media (min-width: 640px) {
  .card-info {
    padding: 12px 13px 10px;
  }
}

.card-title {
  font-size: 13px;
  font-weight: 700;
  color: var(--color-text);
  line-height: 1.35;
  min-height: 35px;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.card-title a {
  color: inherit;
  text-decoration: none;
}

.card-title a:hover {
  color: var(--color-primary-700);
}

.card-price-row {
  margin-top: 6px;
  display: flex;
  align-items: baseline;
  gap: 4px;
  flex-wrap: wrap;
}

.card-price {
  font-size: 15.5px;
  font-weight: 800;
  color: var(--color-primary-700);
  font-variant-numeric: tabular-nums;
}

.card-price-unit {
  font-size: 10.5px;
  color: var(--color-text-subtle);
}

.card-meta-row {
  margin-top: 6px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  font-size: 10.5px;
}

.min-order-pill {
  background-color: var(--color-surface-subtle);
  color: var(--color-text-muted);
  font-weight: 600;
  padding: 2px 6px;
  border-radius: var(--radius-xs);
}

.size-tag {
  color: var(--color-text-subtle);
  font-weight: 600;
}

.card-stock-row {
  margin-top: 8px;
  padding-top: 7px;
  border-top: 1px solid var(--color-surface-subtle);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  font-size: 11px;
}

.stock-lbl {
  color: var(--color-text-muted);
}

.stock-val {
  font-weight: 700;
  color: var(--color-text);
}

.stock-val.is-low {
  color: var(--color-warning);
}

.stock-val.is-empty {
  color: var(--color-danger);
}

/* Footer: Stepper & Add to Cart */
.card-footer {
  padding: 0 11px 11px;
  display: flex;
  flex-direction: column;
  gap: 7px;
}

/* Aksi pemesanan tersedia di halaman detail produk, bukan di kartu katalog. */
.detail-link-btn {
  width: 100%;
  min-height: 36px;
  padding: 8px 10px;
  border: 1px solid var(--color-primary-600);
  border-radius: var(--radius-md);
  color: var(--color-primary-700);
  background-color: var(--color-primary-50);
  font-size: 12px;
  font-weight: 700;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  transition: background-color var(--transition-fast), color var(--transition-fast);
}

.detail-link-btn:hover {
  color: #FFFFFF;
  background-color: var(--color-primary-600);
}

.qty-stepper,
.add-cart-btn {
  display: none;
}

@media (min-width: 640px) {
  .card-footer {
    padding: 0 13px 13px;
  }
}

.qty-stepper {
  display: grid;
  grid-template-columns: 32px minmax(0, 1fr) 32px;
  align-items: center;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  overflow: hidden;
  background-color: var(--color-surface);
}

.qty-step-btn {
  height: 30px;
  display: flex;
  align-items: center;
  justify-content: center;
  background-color: var(--color-surface-subtle);
  color: var(--color-text);
  font-weight: 700;
  font-size: 15px;
  transition: background-color var(--transition-fast);
}

.qty-step-btn:hover:not(:disabled) {
  background-color: var(--color-primary-100);
  color: var(--color-primary-700);
}

.qty-step-btn:disabled {
  opacity: 0.35;
  cursor: not-allowed;
}

.qty-step-input {
  width: 100%;
  height: 30px;
  border: none;
  text-align: center;
  font-size: 12.5px;
  font-weight: 700;
  color: var(--color-text);
  background: transparent;
  outline: none;
}

.add-cart-btn {
  width: 100%;
  min-height: 36px;
  padding: 7px 10px;
  border-radius: var(--radius-md);
  background-color: var(--color-primary-600);
  color: #FFFFFF;
  font-size: 12px;
  font-weight: 700;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 5px;
  transition: background-color var(--transition-fast);
}

.add-cart-btn:hover {
  background-color: var(--color-primary-700);
}

.add-cart-btn.in-cart {
  background-color: var(--color-primary-50);
  color: var(--color-primary-700);
  border: 1px solid var(--color-primary-600);
}

.add-cart-btn.in-cart:hover {
  background-color: var(--color-primary-100);
}

.out-of-stock-note {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  padding: 8px;
  border-radius: var(--radius-md);
  background-color: var(--color-danger-bg);
  color: var(--color-danger);
  font-size: 11px;
  font-weight: 600;
  text-align: center;
}

@media (prefers-reduced-motion: reduce) {
  .hero-slider-track,
  .product-card,
  .card-thumb-img,
  .top-thumb-img {
    transition: none;
  }
}
</style>
