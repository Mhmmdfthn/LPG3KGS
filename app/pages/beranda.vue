<script setup lang="ts">
import { formatRupiah, formatQuantity, formatSizeKg } from '~/composables/useFormatters'
import type { UserRole } from '~/types/models'

definePageMeta({
  layout: false
})

const { currentUser, isLoggedIn, refresh, login, demoLogin, logout } = useAuth()
const { products: apiProducts, ensureLoaded } = useProducts()
const { getVisual } = useProductVisuals()
const { api } = useApi()
const { showSuccess, showError } = useNotification()

// State login modal & mobile menu
const showLoginModal = ref(false)
const mobileMenuOpen = ref(false)
const loginForm = reactive({
  identity: '',
  password: ''
})
const showPassword = ref(false)
const isLoggingIn = ref(false)
const loginError = ref('')
const activeDemoRole = ref('')
const demoRoles = ref<UserRole[]>(['admin', 'karyawan', 'pengecer'])
const catalogLoading = ref(true)
const catalogError = ref('')

async function loadCatalog() {
  catalogLoading.value = true
  catalogError.value = ''
  try {
    await ensureLoaded(true)
  } catch (err: unknown) {
    catalogError.value = err instanceof Error ? err.message : 'Gagal memuat katalog pangkalan.'
  } finally {
    catalogLoading.value = false
  }
}

const catalogProducts = computed(() =>
  apiProducts.value
    .filter(product => product.active && product.size_kg !== null)
    .sort((a, b) => Number(a.size_kg ?? Infinity) - Number(b.size_kg ?? Infinity))
)

async function handleProductClick(productId: string) {
  await navigateTo(`/retailer/catalog/${productId}`)
}

function handleCatalogImageError(event: Event, product: (typeof apiProducts.value)[number]) {
  const visual = getVisual(product.size_kg, product.name, product.image_url)
  const target = event.target as HTMLImageElement
  if (target && !target.dataset.fallbackApplied) {
    target.dataset.fallbackApplied = 'true'
    target.src = visual.fallback
  }
}

// WhatsApp link
const ownerPhone = '6285713812951'
const whatsappLink = computed(() => {
  const msg = encodeURIComponent(
    'Halo Pak/Bu, saya mitra pengecer ingin menanyakan aktivasi akun di portal pangkalan LPG.'
  )
  return `https://wa.me/${ownerPhone}?text=${msg}`
})
const pangkalanAddress = 'Dukuh Penunggalan, RT 04 RW 01, Desa Kebakalan, Kecamatan Karanggayam, Kabupaten Kebumen'
const mapsLink = 'https://maps.app.goo.gl/d5To4dgaym6xcbBT9'
const youtubeLink = 'https://youtube.com/@gaslpg-x3v?si=ec37ISOe1e6Nt8ng'

// ── Animasi: entrance saat load + scroll-reveal ──
const observerCallback: IntersectionObserverCallback = (entries) => {
  entries.forEach((entry) => {
    if (entry.isIntersecting) {
      ;(entry.target as HTMLElement).dataset.visible = 'true'
      observer?.unobserve(entry.target)
    }
  })
}

let observer: IntersectionObserver | null = null

// Sinkronkan sesi aktif dan ambil demo roles jika demo login aktif
onMounted(async () => {
  // 1. Setup observer LANGSUNG tanpa menunggu API
  observer = new IntersectionObserver(observerCallback, {
    threshold: 0.12,
    rootMargin: '0px'
  })
  nextTick(() => {
    const root = document.querySelector('.landing-page-root')
    const viewportBottom = window.innerHeight

    // 1. Aktifkan state hidden untuk elemen scroll-reveal
    root?.classList.add('anim-ready')

    // 2. Elemen .anim-enter yang sudah terlihat saat load dibiarkan:
    //    animasi CSS-nya sudah berjalan sejak paint pertama (tanpa kedip).
    //    Yang masih di bawah viewport dipindah ke scroll-reveal agar
    //    beranimasi saat benar-benar digulir ke layar.
    document.querySelectorAll('.anim-enter').forEach((el) => {
      const rect = el.getBoundingClientRect()
      if (rect.top >= viewportBottom) {
        el.classList.remove('anim-enter')
        el.classList.add('anim-reveal')
      }
    })

    document.querySelectorAll('.anim-reveal').forEach((el) => {
      observer?.observe(el)
    })
  })

  // 2. API calls jalan setelahnya, tidak memblokir observer
  await Promise.allSettled([refresh().catch(() => {}), loadCatalog()])
  try {
    const res = await api<{ roles: UserRole[] }>('/auth/demo-roles')
    if (res.roles && res.roles.length > 0) {
      demoRoles.value = res.roles
    }
  } catch {
    // Tetap sediakan 3 role standar
  }
})

onUnmounted(() => {
  observer?.disconnect()
})

const roleLabels: Record<string, string> = {
  admin: 'Admin / Pemilik',
  karyawan: 'Karyawan',
  pengecer: 'Mitra Pengecer'
}

const demoRoleShortLabels: Record<string, string> = {
  admin: 'Admin',
  karyawan: 'Karyawan',
  pengecer: 'Pengecer'
}

function redirectByRole(role?: string) {
  if (role === 'admin') navigateTo('/admin')
  else if (role === 'karyawan') navigateTo('/staff')
  else navigateTo('/retailer')
}

function openLoginModal() {
  if (isLoggedIn.value) {
    redirectByRole(currentUser.value?.role)
    return
  }
  loginError.value = ''
  showLoginModal.value = true
}

function closeLoginModal() {
  showLoginModal.value = false
  loginError.value = ''
}

async function handleModalLogin() {
  if (!loginForm.identity.trim() || !loginForm.password) {
    loginError.value = 'Mohon masukkan username/email dan kata sandi.'
    return
  }

  isLoggingIn.value = true
  loginError.value = ''

  try {
    const loggedUser = await login(loginForm.identity.trim(), loginForm.password)
    showSuccess(`Selamat datang kembali, ${loggedUser.name}!`, 'Masuk Berhasil')
    closeLoginModal()
    redirectByRole(loggedUser.role)
  } catch (err: any) {
    loginError.value = err.message || 'Username atau kata sandi tidak valid.'
  } finally {
    isLoggingIn.value = false
  }
}

async function handleModalDemoLogin(role: UserRole) {
  if (isLoggingIn.value) return
  isLoggingIn.value = true
  activeDemoRole.value = role
  loginError.value = ''

  try {
    const loggedUser = await demoLogin(role)
    showSuccess(`Selamat datang kembali, ${loggedUser.name}!`, 'Masuk Berhasil')
    closeLoginModal()
    redirectByRole(loggedUser.role)
  } catch (err: any) {
    loginError.value = err.message || 'Gagal masuk demo.'
  } finally {
    isLoggingIn.value = false
    activeDemoRole.value = ''
  }
}

async function handleLogout() {
  await logout()
  showSuccess('Anda berhasil keluar.', 'Keluar')
  // Redirect to homepage after logout
  await navigateTo('/')
}

// Fallback gambar jika gambar gagal dimuat
const fallbackSvgs: Record<string, string> = {
  '3 KG': 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="600" height="400" viewBox="0 0 600 400"><rect width="600" height="400" fill="%23059669"/><text x="50%" y="45%" dominant-baseline="middle" text-anchor="middle" font-family="sans-serif" font-weight="bold" font-size="28" fill="%23ffffff">LPG 3 kg (Melon)</text><text x="50%" y="60%" dominant-baseline="middle" text-anchor="middle" font-family="sans-serif" font-size="16" fill="%23A7F3D0">Distribusi Resmi Subsidi</text></svg>',
  '5,5 KG': 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="600" height="400" viewBox="0 0 600 400"><rect width="600" height="400" fill="%23DB2777"/><text x="50%" y="45%" dominant-baseline="middle" text-anchor="middle" font-family="sans-serif" font-weight="bold" font-size="28" fill="%23ffffff">Bright Gas 5,5 kg</text><text x="50%" y="60%" dominant-baseline="middle" text-anchor="middle" font-family="sans-serif" font-size="16" fill="%23FBCFE8">Non-Subsidi Katup Ganda</text></svg>',
  '12 KG': 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="600" height="400" viewBox="0 0 600 400"><rect width="600" height="400" fill="%23E11D48"/><text x="50%" y="45%" dominant-baseline="middle" text-anchor="middle" font-family="sans-serif" font-weight="bold" font-size="28" fill="%23ffffff">Bright Gas 12 kg</text><text x="50%" y="60%" dominant-baseline="middle" text-anchor="middle" font-family="sans-serif" font-size="16" fill="%23FECDD3">Kapasitas Besar UMKM</text></svg>'
}

const heroFallback = 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="800" height="600" viewBox="0 0 800 600"><rect width="800" height="600" fill="%23064E3B"/><text x="50%" y="45%" dominant-baseline="middle" text-anchor="middle" font-family="sans-serif" font-weight="bold" font-size="32" fill="%23ffffff">Pangkalan LPG Kebakalan</text><text x="50%" y="55%" dominant-baseline="middle" text-anchor="middle" font-family="sans-serif" font-size="18" fill="%2334D399">Distribusi Resmi & Manajemen Stok</text></svg>'

function handleImageError(event: Event, key: string) {
  const target = event.target as HTMLImageElement
  if (target) {
    target.src = fallbackSvgs[key] || heroFallback
  }
}

function handleHeroImageError(event: Event) {
  const target = event.target as HTMLImageElement
  if (target) {
    target.src = heroFallback
  }
}

// Alur pemesanan
const orderSteps = [
  {
    step: 'Langkah 01',
    title: 'Masuk Akun',
    desc: 'Login memakai username & sandi pengecer yang telah diaktifkan pemilik.'
  },
  {
    step: 'Langkah 02',
    title: 'Ajukan Pesanan',
    desc: 'Pilih produk dan jumlah tabung sesuai stok tersedia di katalog.'
  },
  {
    step: 'Langkah 03',
    title: 'Stok Disisihkan',
    desc: 'Pemilik mengonfirmasi pesanan sehingga kuota Anda aman dari perebutan.'
  },
  {
    step: 'Langkah 04',
    title: 'Serah-Terima',
    desc: 'Ambil barang di pangkalan dengan membawa tabung kosong sesuai pesanan.'
  }
]
</script>

<template>
  <div class="landing-page-root">
    <!-- 1. STICKY HEADER -->
    <header class="landing-header">
      <div class="header-inner">
        <!-- Brand Identity -->
        <a href="#" class="brand-link">
          <div class="brand-logo-box">
            <!-- Ikon Api / Energi Minimalis -->
            <svg xmlns="http://www.w3.org/2000/svg" class="flame-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z"/>
            </svg>
          </div>
          <div class="brand-text-col">
            <span class="brand-title">
              <span class="brand-line-1">Pangkalan LPG</span>
              <span class="brand-line-2 text-emerald">Kebakalan</span>
            </span>
            <span class="brand-subtitle">
              Agen Resmi Pertamina &bull; Mitra B2B
            </span>
          </div>
        </a>

        <!-- Desktop Navigation Links -->
        <nav class="nav-menu">
          <a href="#katalog" class="nav-item">Katalog Tabung</a>
          <a href="#alur" class="nav-item">Cara Pemesanan</a>
          <a href="#operasional" class="nav-item">Jadwal & Ketentuan</a>
        </nav>

        <!-- Primary Action & Mobile Menu Toggle -->
        <div class="header-actions">
          <template v-if="isLoggedIn && currentUser">
            <button
              type="button"
              class="btn-dashboard"
              @click="redirectByRole(currentUser?.role)"
            >
              <span>Dashboard <span class="role-badge-text">({{ roleLabels[currentUser.role] || currentUser.role }})</span></span>
              <svg xmlns="http://www.w3.org/2000/svg" class="icon-arrow" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
                <path d="M5 12h14"/><path d="m12 5 7 7-7 7"/>
              </svg>
            </button>
            <button
              type="button"
              class="btn-logout-minimal"
              title="Keluar"
              @click="handleLogout"
            >
              Keluar
            </button>
          </template>

          <template v-else>
            <button
              type="button"
              class="btn-login-main"
              @click="openLoginModal"
            >
              <span>Masuk</span>
              <svg xmlns="http://www.w3.org/2000/svg" class="icon-arrow" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
                <path d="M5 12h14"/><path d="m12 5 7 7-7 7"/>
              </svg>
            </button>
          </template>

          <!-- Tombol Menu Hamburger Khusus Layar Mobile -->
          <button
            type="button"
            class="btn-mobile-menu-toggle"
            :aria-expanded="mobileMenuOpen"
            aria-label="Menu navigasi"
            @click="mobileMenuOpen = !mobileMenuOpen"
          >
            <svg v-if="!mobileMenuOpen" xmlns="http://www.w3.org/2000/svg" class="menu-icon-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
              <line x1="4" x2="20" y1="12" y2="12"/><line x1="4" x2="20" y1="6" y2="6"/><line x1="4" x2="20" y1="18" y2="18"/>
            </svg>
            <svg v-else xmlns="http://www.w3.org/2000/svg" class="menu-icon-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
              <line x1="18" x2="6" y1="6" y2="18"/><line x1="6" x2="18" y1="6" y2="18"/>
            </svg>
          </button>
        </div>
      </div>

      <!-- Menu Dropdown Mobile (Muncul saat tombol hamburger diklik) -->
      <div v-show="mobileMenuOpen" class="mobile-dropdown-menu">
        <div class="mobile-menu-links">
          <a href="#katalog" class="mobile-nav-link" @click="mobileMenuOpen = false">
            <span class="mobile-nav-icon"><AppIcon name="package" /></span>
            <span>Katalog Tabung</span>
          </a>
          <a href="#alur" class="mobile-nav-link" @click="mobileMenuOpen = false">
            <span class="mobile-nav-icon"><AppIcon name="zap" /></span>
            <span>Cara Pemesanan</span>
          </a>
          <a href="#operasional" class="mobile-nav-link" @click="mobileMenuOpen = false">
            <span class="mobile-nav-icon"><AppIcon name="clock" /></span>
            <span>Jadwal & Ketentuan Operasional</span>
          </a>
          <a
            :href="whatsappLink"
            target="_blank"
            rel="noopener noreferrer"
            class="mobile-nav-link text-whatsapp"
            @click="mobileMenuOpen = false"
          >
            <span class="mobile-nav-icon"><AppIcon name="chat" /></span>
            <span>Hubungi WhatsApp Pangkalan</span>
          </a>
        </div>

        <div class="mobile-menu-footer">
          <template v-if="isLoggedIn && currentUser">
            <button
              type="button"
              class="btn-mobile-auth-primary"
              @click="redirectByRole(currentUser?.role); mobileMenuOpen = false"
            >
              Buka Dashboard ({{ roleLabels[currentUser.role] || currentUser.role }})
            </button>
            <button
              type="button"
              class="btn-mobile-auth-logout"
              @click="handleLogout(); mobileMenuOpen = false"
            >
              Keluar Akun
            </button>
          </template>
          <template v-else>
            <button
              type="button"
              class="btn-mobile-auth-primary"
              @click="openLoginModal(); mobileMenuOpen = false"
            >
              Masuk Portal Pengecer
            </button>
            <NuxtLink
              to="/register"
              class="btn-mobile-auth-secondary"
              @click="mobileMenuOpen = false"
            >
              Daftar Akun Pengecer Baru
            </NuxtLink>
          </template>
        </div>
      </div>
    </header>

    <main class="landing-main">
      <!-- 2. HERO SECTION -->
      <section class="section-hero">
        <div class="hero-grid">
          <!-- Kolom Kiri: Copywriting & CTA -->
          <div class="hero-content anim-hero-entrance">
            <div class="hero-badge anim-hero-item" style="--hero-delay: 0.1s">
              <span class="ping-wrap">
                <span class="ping-circle"></span>
                <span class="ping-dot"></span>
              </span>
              <span class="hero-badge-text">Sistem Pemesanan Mitra Pengecer Resmi</span>
            </div>

            <h1 class="hero-heading anim-hero-item" style="--hero-delay: 0.2s">
              Pasokan Stok LPG <br class="mobile-break" /><span class="text-gradient">Lebih Pasti & Terjadwal.</span>
            </h1>

            <p class="hero-desc anim-hero-item" style="--hero-delay: 0.3s">
              Kemudahan bagi warung dan pengecer resmi untuk mengecek ketersediaan tabung penuh, mengajukan pesanan langsung dari HP, serta memantau riwayat transaksi dan catatan bon dengan akurat.
            </p>

            <!-- Tombol CTA -->
            <div class="cta-group anim-hero-item" style="--hero-delay: 0.4s">
              <button
                type="button"
                class="btn-cta-primary"
                @click="openLoginModal"
              >
                <span>{{ isLoggedIn ? 'Buka Dashboard Portal' : 'Masuk Portal Pengecer' }}</span>
                <svg xmlns="http://www.w3.org/2000/svg" class="icon-cta" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
                  <path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4"/><polyline points="10 17 15 12 10 7"/><line x1="15" x2="3" y1="12" y2="12"/>
                </svg>
              </button>

              <a
                :href="whatsappLink"
                target="_blank"
                rel="noopener noreferrer"
                class="btn-cta-secondary"
              >
                <span>Hubungi Pangkalan</span>
              </a>
            </div>

            <!-- Trust Micro-Metrics -->
            <div class="trust-metrics anim-hero-item" style="--hero-delay: 0.5s">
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
          </div>

          <!-- Kolom Kanan: Foto Operasional Pangkalan -->
          <div class="hero-visual anim-hero-image">
            <div class="hero-card-img">
              <img
                src="/images/hero-pangkalan.jpg"
                alt="Operasional Distribusi Tabung Gas LPG Pangkalan"
                class="hero-img"
                width="730"
                height="484"
                fetchpriority="high"
                decoding="async"
                @error="handleHeroImageError"
              />
              <div class="hero-img-overlay">
                <div>
                  <span class="overlay-tag">Mitra UMKM Resmi</span>
                  <p class="overlay-title">Pangkalan LPG Kebakalan</p>
                  <p class="overlay-desc">Melayani distribusi pengecer warung & kebutuhan rumah tangga sekitar</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <!-- 3. KATALOG PRODUK -->
      <section id="katalog" class="section-katalog">
        <div class="katalog-header anim-enter">
          <div>
            <span class="section-subtag">Katalog Pangkalan</span>
            <h2 class="section-heading">Varian Tabung Tersedia</h2>
          </div>
          <p class="katalog-notice">
            Angka sisa stok dan harga grosir ditampilkan setelah pengecer masuk ke akun masing-masing.
          </p>
        </div>

        <div v-if="catalogLoading" class="catalog-state-grid" aria-label="Memuat katalog">
          <div v-for="n in 3" :key="n" class="product-skeleton" />
        </div>

        <div v-else-if="catalogError" class="catalog-state" role="alert">
          <strong>Katalog belum dapat dimuat</strong>
          <span>{{ catalogError }}</span>
          <button type="button" class="catalog-retry-btn" @click="loadCatalog">Coba Lagi</button>
        </div>

        <div v-else-if="catalogProducts.length === 0" class="catalog-state">
          <strong>Belum ada produk aktif</strong>
          <span>Produk baru yang ditambahkan admin akan tampil di sini.</span>
        </div>

        <div v-else class="products-grid">
          <article
            v-for="(product, pIdx) in catalogProducts"
            :key="product.id"
            class="product-card anim-enter"
            :style="{ '--stagger-index': pIdx }"
            role="link"
            tabindex="0"
            :aria-label="`Lihat detail ${product.name}`"
            @click="handleProductClick(product.id)"
            @keydown.enter="handleProductClick(product.id)"
          >
            <div class="product-thumb-wrap">
              <img
                v-if="getVisual(product.size_kg, product.name, product.image_url).image"
                :src="getVisual(product.size_kg, product.name, product.image_url).image"
                :alt="product.name"
                class="product-img"
                loading="lazy"
                decoding="async"
                @error="handleCatalogImageError($event, product)"
              />
              <div
                v-else
                class="product-placeholder"
                :class="getVisual(product.size_kg, product.name, product.image_url).iconBgClass"
              >
                {{ getVisual(product.size_kg, product.name, product.image_url).shortLabel }}
              </div>
              <span
                class="product-stock-badge"
                :class="Number(product.available_qty) <= 0 ? 'is-empty' : product.low_stock ? 'is-low' : 'is-ready'"
              >
                {{ Number(product.available_qty) <= 0 ? 'Stok Habis' : product.low_stock ? 'Stok Terbatas' : 'Tersedia' }}
              </span>
              <span class="product-badge" :class="getVisual(product.size_kg, product.name, product.image_url).badgeClass">
                {{ getVisual(product.size_kg, product.name, product.image_url).category }}
              </span>
            </div>

            <div class="product-info">
              <div class="product-title-row">
                <h3 class="product-title">{{ product.name }}</h3>
                <span class="product-short-pill" :class="getVisual(product.size_kg, product.name, product.image_url).iconBgClass">
                  {{ product.size_kg === null ? 'Aksesoris' : formatSizeKg(product.size_kg) }}
                </span>
              </div>
              <p class="product-desc">{{ getVisual(product.size_kg, product.name, product.image_url).description }}</p>
              <div class="product-price-row">
                <strong>{{ formatRupiah(product.price) }}</strong>
                <span>/ {{ product.size_kg === null ? 'unit' : 'tabung' }}</span>
              </div>
            </div>

            <div class="product-card-footer">
              <span class="product-footer-label">
                Stok: {{ formatQuantity(product.available_qty, product.size_kg === null ? 'unit' : 'tabung') }}
              </span>
              <span class="product-login-note">Lihat detail <AppIcon name="arrow-right" size="12" /></span>
            </div>
          </article>
        </div>
      </section>

      <!-- 4. ALUR PEMESANAN (BENTO STEPS) -->
      <section id="alur" class="section-alur">
        <div class="bento-dark-box">
          <div class="bento-intro anim-enter">
            <span class="bento-subtag">Cara Kerja Sistem</span>
            <h2 class="bento-title">Empat Langkah Pesan dari Ponsel</h2>
            <p class="bento-desc">
              Dirancang ringkas agar pengecer tidak perlu datang jauh-jauh saat stok kosong.
            </p>
          </div>

          <div class="steps-grid">
            <div
              v-for="(step, idx) in orderSteps"
              :key="idx"
              class="step-card anim-enter"
              :style="{ '--stagger-index': idx }"
            >
              <div>
                <span class="step-num-pill">{{ step.step }}</span>
                <h3 class="step-title">{{ step.title }}</h3>
                <p class="step-desc">{{ step.desc }}</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <!-- 5. OPERASIONAL & KEBIJAKAN -->
      <section id="operasional" class="section-operasional">
        <div class="operasional-grid">
          <!-- Kartu Jadwal & Lokasi -->
          <div class="info-card anim-enter" :style="{ '--stagger-index': 0 }">
            <div>
              <span class="card-meta-tag">Jadwal & Lokasi</span>
              <h3 class="card-title-lg">Operasional Pangkalan</h3>

              <div class="info-list">
                <div class="info-row">
                  <span class="info-lbl">Pasokan Truk Agen</span>
                  <span class="info-val-badge">Rabu & Sabtu</span>
                </div>

                <div class="info-row">
                  <span class="info-lbl">Jam Buka Pangkalan</span>
                  <span class="info-val-bold">07.00 – 17.00 WIB</span>
                </div>

                <div class="info-block">
                  <span class="info-lbl block-lbl">Alamat Mitra UMKM</span>
                  <a
                    :href="mapsLink"
                    target="_blank"
                    rel="noopener noreferrer"
                    class="info-val-link"
                  >
                    {{ pangkalanAddress }}
                  </a>
                </div>
              </div>
            </div>
          </div>

          <!-- Kartu Batasan Subsidi LPG 3 kg -->
          <div class="subsidi-card anim-enter" :style="{ '--stagger-index': 1 }">
            <div>
              <div class="subsidi-pill">
                Ketentuan Resmi Subsidi
              </div>
              <h3 class="card-title-lg mb-2">Batas Layanan LPG 3 kg</h3>
              <p class="subsidi-intro">
                Sistem ini berfokus pada manajemen stok operasional pangkalan dan pemesanan mitra pengecer terdaftar.
              </p>

              <ul class="subsidi-points">
                <li class="subsidi-point">
                  <span class="num-circle">1</span>
                  <span>Website <strong>tidak mengumpulkan atau menyimpan data NIK/KTP</strong> konsumen.</span>
                </li>
                <li class="subsidi-point">
                  <span class="num-circle">2</span>
                  <span>Pendataan resmi LPG 3 kg masyarakat umum tetap dijalankan terpisah melalui aplikasi <strong>MAP Pertamina</strong> di pangkalan.</span>
                </li>
                <li class="subsidi-point">
                  <span class="num-circle">3</span>
                  <span>Pengecer baru wajib menghubungi pemilik pangkalan atau mendaftar di sistem untuk aktivasi akun.</span>
                </li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      <!-- 6. DEMO & ROLE ACCESS BAR (PENGEMBANG / EVALUASI) -->
      <section v-if="demoRoles.length > 0 || !isLoggedIn" class="section-quick-access">
        <div class="quick-access-box anim-enter">
          <div class="quick-access-head">
            <span class="quick-access-title">Akses Uji Coba Role & Halaman Sistem</span>
            <span class="quick-access-hint">Navigasi cepat untuk demo & peninjauan sistem</span>
          </div>

          <div class="quick-access-links">
            <button
              v-for="role in demoRoles"
              :key="role"
              type="button"
              class="quick-pill-btn"
              :disabled="isLoggingIn"
              @click="handleModalDemoLogin(role)"
            >
              <span class="pill-role-icon"><AppIcon name="zap" /></span>
              <span>Masuk Demo {{ roleLabels[role] || role }}</span>
            </button>

            <NuxtLink to="/login" class="quick-pill-link">
              <span>Halaman Login</span>
            </NuxtLink>

            <NuxtLink to="/register" class="quick-pill-link">
              <span>Form Registrasi</span>
            </NuxtLink>

            <NuxtLink to="/preview-components" class="quick-pill-link">
              <span>Galeri Komponen</span>
            </NuxtLink>
          </div>
        </div>
      </section>
    </main>

    <!-- 7. FOOTER INFORMASI MITRA UMKM -->
    <footer class="landing-footer">
      <div class="footer-inner">
        <div class="footer-brand-block">
          <span class="footer-brand-title">Pangkalan LPG Kebakalan</span>
          <p>Mitra distribusi resmi tabung LPG 3 kg & Bright Gas.</p>
        </div>
        <div class="footer-info-grid">
          <a
            :href="mapsLink"
            target="_blank"
            rel="noopener noreferrer"
            class="footer-info-link"
          >
            <strong>Lokasi Pangkalan</strong>
            <span>{{ pangkalanAddress }}</span>
          </a>
          <a
            :href="whatsappLink"
            target="_blank"
            rel="noopener noreferrer"
            class="footer-info-link"
          >
            <strong>WhatsApp</strong>
            <span>0857-1381-2951</span>
          </a>
          <a
            :href="youtubeLink"
            target="_blank"
            rel="noopener noreferrer"
            class="footer-info-link"
          >
            <strong>YouTube</strong>
            <span>@gaslpg-x3v</span>
          </a>
          <div class="footer-info-link">
            <strong>Jam Operasional</strong>
            <span>07.00–17.00 WIB</span>
          </div>
        </div>
        <div class="footer-bottom">
          <span>&copy; {{ new Date().getFullYear() }} Pangkalan LPG Kebakalan</span>
          <span>Rabu & Sabtu: jadwal pasokan agen</span>
        </div>
      </div>
    </footer>

    <!-- MODAL MASUK / LOGIN -->
    <div
      v-show="showLoginModal"
      class="modal-backdrop-layer"
      @click.self="closeLoginModal"
    >
      <div class="modal-dialog-box" role="dialog" aria-modal="true">
        <div class="modal-header-row">
          <h3 class="modal-heading">Masuk Portal</h3>
          <button
            type="button"
            class="btn-close-modal"
            aria-label="Tutup modal"
            @click="closeLoginModal"
          >
            <AppIcon name="x" size="16" />
          </button>
        </div>

        <p class="modal-subtext">
          Gunakan akun Pemilik, Karyawan, atau Mitra Pengecer terdaftar.
        </p>

        <!-- Alert Error Banner -->
        <div v-if="loginError" class="modal-alert-error" role="alert">
          <span class="alert-icon"><AppIcon name="alert-triangle" /></span>
          <span>{{ loginError }}</span>
        </div>

        <form class="modal-form" @submit.prevent="handleModalLogin">
          <div class="form-control-wrap">
            <label class="form-label" for="login-identity">Username atau Email</label>
            <input
              id="login-identity"
              v-model="loginForm.identity"
              type="text"
              required
              placeholder="Contoh: admin / warung_berkah"
              class="form-input"
            />
          </div>

          <div class="form-control-wrap">
            <div class="password-label-row">
              <label class="form-label" for="login-pass">Kata Sandi</label>
              <button
                type="button"
                class="btn-toggle-eye"
                @click="showPassword = !showPassword"
              >
                {{ showPassword ? 'Sembunyikan' : 'Lihat' }}
              </button>
            </div>
            <input
              id="login-pass"
              v-model="loginForm.password"
              :type="showPassword ? 'text' : 'password'"
              required
              placeholder="••••••••"
              class="form-input"
            />
          </div>

          <button
            type="submit"
            class="btn-submit-login"
            :disabled="isLoggingIn"
          >
            <span v-if="isLoggingIn">Memproses...</span>
            <span v-else>Masuk ke Dashboard</span>
          </button>
        </form>

        <!-- Quick Demo Login Buttons (Akun Demo) -->
        <div v-if="demoRoles.length > 0" class="demo-login-drawer">
          <div class="demo-drawer-head">
            <span class="demo-tag">AKUN DEMO</span>
            <span class="demo-hint">Sekali klik langsung masuk</span>
          </div>
          <div class="demo-buttons-row">
            <button
              v-for="role in demoRoles"
              :key="role"
              type="button"
              class="btn-demo-chip"
              :disabled="isLoggingIn"
              @click="handleModalDemoLogin(role)"
            >
              {{ activeDemoRole === role ? 'Masuk...' : (demoRoleShortLabels[role] || role) }}
            </button>
          </div>
          <p class="demo-login-subnote">
            Khusus demo/UAT di lingkungan pengembangan.
          </p>
        </div>

        <div class="modal-footer-nav">
          <NuxtLink to="/login" class="link-full-page" @click="closeLoginModal">
            Buka Halaman Login Penuh
          </NuxtLink>
          <div class="register-prompt">
            <span>Belum memiliki akun pengecer?</span>
            <NuxtLink to="/register" class="link-register" @click="closeLoginModal">
              Daftar sebagai Pengecer
            </NuxtLink>
          </div>
        </div>
      </div>
    </div>

    <!-- Toast Notifications -->
    <ToastContainer />
  </div>
</template>

<style scoped>
/* ==========================================================================
   LANDING PAGE STYLES - PANGKALAN LPG BERKAH JAYA
   Compact, Modern, Cohesive & Mobile-First
   ========================================================================== */

/* Root & Smooth Scroll */
.landing-page-root {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  background-color: #FAFAFA;
  color: #18181B;
  font-family: 'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
  -webkit-font-smoothing: antialiased;
  scroll-behavior: smooth;
  overflow-x: hidden;
}

/* Offset anchor scrolling so sticky header doesn't cover section headings */
#katalog,
#alur,
#operasional {
  scroll-margin-top: 68px;
}

@media (min-width: 1024px) {
  #katalog,
  #alur,
  #operasional {
    scroll-margin-top: 76px;
  }
}

/* ==========================================================================
   1. STICKY HEADER & RESPONSIVE NAVIGATION
   ========================================================================== */
.landing-header {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  width: 100%;
  z-index: 40;
  background-color: rgba(255, 255, 255, 0.96);
  backdrop-filter: blur(12px);
  -webkit-backdrop-filter: blur(12px);
  border-bottom: 1px solid #E4E4E7;
  height: 54px;
  transition: height 150ms ease;
}

@media (min-width: 768px) {
  .landing-header {
    height: 62px;
  }
}

.header-inner {
  max-width: 1140px;
  margin: 0 auto;
  padding: 0 12px;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

@media (min-width: 640px) {
  .header-inner {
    padding: 0 18px;
    gap: 12px;
  }
}

@media (min-width: 1024px) {
  .header-inner {
    padding: 0 24px;
    gap: 16px;
  }
}

/* Brand Link */
.brand-link {
  display: flex;
  align-items: center;
  gap: 8px;
  text-decoration: none;
  min-width: 0;
  flex-shrink: 1;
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
  width: 16px;
  height: 16px;
  stroke: #ffffff;
}

@media (min-width: 768px) {
  .flame-svg {
    width: 19px;
    height: 19px;
  }
}

.brand-text-col {
  display: flex;
  flex-direction: column;
  min-width: 0;
}

.brand-title {
  display: flex;
  flex-direction: column;
  font-weight: 800;
  font-size: 11.5px;
  line-height: 1.15;
  letter-spacing: -0.01em;
}

.brand-line-1 {
  color: #09090B;
  white-space: nowrap;
}

.brand-line-2 {
  color: #059669;
  white-space: nowrap;
}

@media (min-width: 640px) {
  .brand-title {
    display: inline;
    font-size: 15px;
    line-height: 1.2;
    letter-spacing: -0.02em;
  }
  .brand-line-1 {
    display: inline;
  }
  .brand-line-2 {
    display: inline;
    margin-left: 4px;
  }
}

@media (min-width: 1024px) {
  .brand-title {
    font-size: 15.5px;
  }
}

.text-emerald {
  color: #059669;
}

.brand-subtitle {
  font-size: 11px;
  font-weight: 500;
  color: #71717A;
  margin-top: 1px;
  display: none;
}

@media (min-width: 640px) {
  .brand-subtitle {
    display: block;
  }
}

/* Desktop Navigation Menu */
.nav-menu {
  display: none;
  align-items: center;
  gap: 22px;
  font-size: 13px;
  font-weight: 600;
  color: #52525B;
}

@media (min-width: 768px) {
  .nav-menu {
    display: flex;
  }
}

@media (min-width: 1024px) {
  .nav-menu {
    gap: 28px;
    font-size: 13.5px;
  }
}

.nav-item {
  color: #52525B;
  text-decoration: none;
  padding: 4px 0;
  transition: color 150ms ease;
}

.nav-item:hover {
  color: #059669;
}

/* Header Actions */
.header-actions {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-shrink: 0;
}

@media (min-width: 640px) {
  .header-actions {
    gap: 8px;
  }
}

.btn-login-main {
  background-color: #09090B;
  color: #ffffff;
  font-size: 11.5px;
  font-weight: 600;
  padding: 6px 11px;
  border-radius: 8px;
  display: inline-flex;
  align-items: center;
  gap: 4px;
  cursor: pointer;
  border: none;
  transition: all 150ms ease;
  min-height: 32px;
  flex-shrink: 0;
}

.btn-login-main .icon-arrow {
  display: none;
}

@media (min-width: 640px) {
  .btn-login-main {
    font-size: 13px;
    padding: 7px 16px;
    border-radius: 10px;
    min-height: 36px;
    gap: 6px;
  }
  .btn-login-main .icon-arrow {
    display: inline-block;
  }
}

.btn-login-main:hover {
  background-color: #059669;
}

.btn-dashboard {
  background-color: #059669;
  color: #ffffff;
  font-size: 11.5px;
  font-weight: 600;
  padding: 6px 10px;
  border-radius: 8px;
  display: inline-flex;
  align-items: center;
  gap: 4px;
  cursor: pointer;
  border: none;
  transition: background-color 150ms ease;
  min-height: 32px;
  flex-shrink: 0;
}

@media (min-width: 640px) {
  .btn-dashboard {
    font-size: 12.5px;
    padding: 7px 14px;
    border-radius: 10px;
    min-height: 36px;
    gap: 6px;
  }
}

.btn-dashboard:hover {
  background-color: #047857;
}

.role-badge-text {
  display: none;
}

@media (min-width: 640px) {
  .role-badge-text {
    display: inline;
  }
}

.btn-logout-minimal {
  font-size: 11px;
  font-weight: 600;
  color: #71717A;
  background: none;
  border: 1px solid #E4E4E7;
  padding: 5px 9px;
  border-radius: 8px;
  cursor: pointer;
  transition: all 150ms ease;
  min-height: 32px;
  flex-shrink: 0;
}

@media (min-width: 640px) {
  .btn-logout-minimal {
    font-size: 12px;
    padding: 6px 12px;
    border-radius: 9px;
    min-height: 36px;
  }
}

.btn-logout-minimal:hover {
  color: #DC2626;
  border-color: #FCA5A5;
  background-color: #FEF2F2;
}

.icon-arrow {
  width: 13px;
  height: 13px;
}

/* Mobile Hamburger Toggle Button */
.btn-mobile-menu-toggle {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  border-radius: 8px;
  background-color: #F4F4F5;
  border: 1px solid #E4E4E7;
  color: #18181B;
  cursor: pointer;
  transition: all 150ms ease;
  flex-shrink: 0;
  padding: 0;
}

@media (min-width: 768px) {
  .btn-mobile-menu-toggle {
    display: none;
  }
}

.btn-mobile-menu-toggle:hover {
  background-color: #E4E4E7;
}

.menu-icon-svg {
  width: 17px;
  height: 17px;
}

/* Mobile Dropdown Navigation Menu */
.mobile-dropdown-menu {
  position: absolute;
  top: 100%;
  left: 0;
  right: 0;
  background-color: #ffffff;
  border-bottom: 1px solid #E4E4E7;
  box-shadow: 0 14px 28px rgba(0, 0, 0, 0.08);
  padding: 10px 12px 14px;
  animation: slideDropdown 160ms ease-out;
}

@keyframes slideDropdown {
  from {
    opacity: 0;
    transform: translateY(-6px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

@media (min-width: 768px) {
  .mobile-dropdown-menu {
    display: none !important;
  }
}

.mobile-menu-links {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.mobile-nav-link {
  display: flex;
  align-items: center;
  gap: 9px;
  padding: 9px 11px;
  border-radius: 9px;
  font-size: 13px;
  font-weight: 600;
  color: #27272A;
  text-decoration: none;
  transition: background-color 150ms ease;
}

.mobile-nav-link:hover,
.mobile-nav-link:active {
  background-color: #F4F4F5;
  color: #059669;
}

.text-whatsapp {
  color: #047857;
}

.mobile-nav-icon {
  font-size: 14px;
}

.mobile-menu-footer {
  margin-top: 10px;
  padding-top: 10px;
  border-top: 1px solid #F4F4F5;
  display: flex;
  flex-direction: column;
  gap: 7px;
}

.btn-mobile-auth-primary {
  width: 100%;
  padding: 10px;
  border-radius: 9px;
  background-color: #059669;
  color: #ffffff;
  font-weight: 700;
  font-size: 13px;
  border: none;
  cursor: pointer;
  text-align: center;
}

.btn-mobile-auth-primary:hover {
  background-color: #047857;
}

.btn-mobile-auth-secondary {
  width: 100%;
  padding: 9px;
  border-radius: 9px;
  background-color: #F8FAFC;
  border: 1px solid #E2E8F0;
  color: #334155;
  font-weight: 600;
  font-size: 12.5px;
  text-decoration: none;
  text-align: center;
  box-sizing: border-box;
}

.btn-mobile-auth-logout {
  width: 100%;
  padding: 9px;
  border-radius: 9px;
  background-color: #FEF2F2;
  border: 1px solid #FECACA;
  color: #DC2626;
  font-weight: 600;
  font-size: 12.5px;
  cursor: pointer;
}

/* ==========================================================================
   2. HERO SECTION (TIGHT & BALANCED SPACING)
   ========================================================================== */
.landing-main {
  flex: 1 1 auto;
  padding-top: 54px;
}

@media (min-width: 768px) {
  .landing-main {
    padding-top: 62px;
  }
}

.section-hero {
  max-width: 1140px;
  margin: 0 auto;
  padding: 16px 12px 18px;
}

@media (min-width: 640px) {
  .section-hero {
    padding: 20px 18px 22px;
  }
}

@media (min-width: 1024px) {
  .section-hero {
    padding: 22px 24px 22px;
  }
}

.hero-grid {
  display: grid;
  grid-template-columns: 1fr;
  gap: 16px;
  align-items: center;
}

@media (min-width: 1024px) {
  .hero-grid {
    grid-template-columns: 1.15fr 0.85fr;
    gap: 32px;
  }
}

.hero-content {
  text-align: left;
}

.hero-badge {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 3px 9px;
  border-radius: 9999px;
  background-color: #ffffff;
  border: 1px solid #E4E4E7;
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.03);
  margin-bottom: 8px;
}

.ping-wrap {
  display: flex;
  position: relative;
  width: 7px;
  height: 7px;
}

.ping-circle {
  animation: ping 1.5s cubic-bezier(0, 0, 0.2, 1) infinite;
  position: absolute;
  width: 100%;
  height: 100%;
  border-radius: 9999px;
  background-color: #34D399;
  opacity: 0.75;
}

.ping-dot {
  position: relative;
  width: 7px;
  height: 7px;
  border-radius: 9999px;
  background-color: #10B981;
}

@keyframes ping {
  75%, 100% {
    transform: scale(2);
    opacity: 0;
  }
}

.hero-badge-text {
  font-size: 11px;
  font-weight: 600;
  color: #3F3F46;
}

.hero-heading {
  font-size: 23px;
  font-weight: 800;
  color: #09090B;
  letter-spacing: -0.025em;
  line-height: 1.18;
  margin-bottom: 8px;
  word-break: break-word;
  overflow-wrap: break-word;
}

.mobile-break {
  display: block;
}

@media (min-width: 480px) {
  .hero-heading {
    font-size: 27px;
  }
}

@media (min-width: 640px) {
  .hero-heading {
    font-size: 30px;
    line-height: 1.16;
    margin-bottom: 10px;
  }
  .mobile-break {
    display: none;
  }
}

@media (min-width: 1024px) {
  .hero-heading {
    font-size: 36px;
    line-height: 1.14;
    margin-bottom: 12px;
  }
}

.text-gradient {
  background: linear-gradient(to right, #059669, #0D9488);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
}

.hero-desc {
  font-size: 12.5px;
  color: #52525B;
  line-height: 1.52;
  margin-bottom: 14px;
  font-weight: 400;
}

@media (min-width: 640px) {
  .hero-desc {
    font-size: 13.5px;
    line-height: 1.56;
    margin-bottom: 16px;
  }
}

@media (min-width: 1024px) {
  .hero-desc {
    font-size: 14.5px;
    line-height: 1.58;
    max-width: 520px;
    margin-bottom: 18px;
  }
}

.cta-group {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

@media (min-width: 480px) {
  .cta-group {
    flex-direction: row;
    align-items: center;
    gap: 10px;
  }
}

.btn-cta-primary {
  background-color: #059669;
  color: #ffffff;
  font-weight: 600;
  font-size: 13px;
  padding: 10px 18px;
  border-radius: 11px;
  border: none;
  box-shadow: 0 4px 12px -3px rgba(5, 150, 105, 0.4);
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  transition: all 150ms ease;
  min-height: 42px;
}

@media (min-width: 1024px) {
  .btn-cta-primary {
    font-size: 13.5px;
    padding: 11px 22px;
    border-radius: 12px;
    min-height: 44px;
  }
}

.btn-cta-primary:hover {
  background-color: #047857;
  transform: translateY(-1px);
}

.btn-cta-secondary {
  background-color: #ffffff;
  color: #27272A;
  font-weight: 600;
  font-size: 13px;
  padding: 10px 16px;
  border-radius: 11px;
  border: 1px solid #E4E4E7;
  text-decoration: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  transition: all 150ms ease;
  min-height: 42px;
}

@media (min-width: 1024px) {
  .btn-cta-secondary {
    font-size: 13.5px;
    padding: 11px 20px;
    border-radius: 12px;
    min-height: 44px;
  }
}

.btn-cta-secondary:hover {
  background-color: #F4F4F5;
  color: #09090B;
}

.icon-cta {
  width: 14px;
  height: 14px;
}

.trust-metrics {
  margin-top: 14px;
  padding-top: 12px;
  border-top: 1px solid #E4E4E7;
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 6px;
}

@media (min-width: 640px) {
  .trust-metrics {
    margin-top: 16px;
    padding-top: 14px;
    gap: 14px;
  }
}

@media (min-width: 1024px) {
  .trust-metrics {
    margin-top: 20px;
    padding-top: 14px;
    gap: 20px;
  }
}

.metric-item {
  text-align: left;
  min-width: 0;
}

.metric-val {
  font-size: 12.5px;
  font-weight: 800;
  color: #09090B;
  line-height: 1.2;
}

@media (min-width: 480px) {
  .metric-val {
    font-size: 14px;
  }
}

@media (min-width: 1024px) {
  .metric-val {
    font-size: 16px;
  }
}

.metric-lbl {
  font-size: 10px;
  color: #71717A;
  margin-top: 2px;
  line-height: 1.3;
}

@media (min-width: 640px) {
  .metric-lbl {
    font-size: 11px;
  }
}

@media (min-width: 1024px) {
  .metric-lbl {
    font-size: 11.5px;
    margin-top: 3px;
  }
}

/* HERO IMAGE CARD */
.hero-visual {
  width: 100%;
}

.hero-card-img {
  position: relative;
  border-radius: 14px;
  overflow: hidden;
  border: 1px solid #E4E4E7;
  box-shadow: 0 4px 14px -2px rgba(0, 0, 0, 0.05);
  background-color: #F4F4F5;
  aspect-ratio: 16 / 10;
}

@media (min-width: 640px) {
  .hero-card-img {
    aspect-ratio: 4 / 3;
    border-radius: 18px;
  }
}

@media (min-width: 1024px) {
  .hero-card-img {
    aspect-ratio: 4 / 3;
    min-height: 280px;
    max-height: 340px;
    border-radius: 20px;
  }
}

.hero-img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}

.hero-img-overlay {
  position: absolute;
  inset-inline: 0;
  bottom: 0;
  background: linear-gradient(to top, rgba(9, 9, 11, 0.95), rgba(9, 9, 11, 0.4) 65%, transparent);
  padding: 12px 14px;
  color: #ffffff;
}

@media (min-width: 1024px) {
  .hero-img-overlay {
    padding: 16px 20px;
  }
}

.overlay-tag {
  display: inline-block;
  font-size: 10px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  color: #34D399;
  margin-bottom: 2px;
}

.overlay-title {
  font-size: 13.5px;
  font-weight: 700;
  line-height: 1.3;
}

@media (min-width: 1024px) {
  .overlay-title {
    font-size: 15.5px;
  }
}

.overlay-desc {
  font-size: 11px;
  color: #D4D4D8;
  margin-top: 1px;
  line-height: 1.35;
}

/* ==========================================================================
   3. KATALOG PRODUK (TIGHT SPACING)
   ========================================================================== */
.section-katalog {
  max-width: 1140px;
  margin: 0 auto;
  padding: 18px 12px 20px;
}

@media (min-width: 640px) {
  .section-katalog {
    padding: 22px 18px 24px;
  }
}

@media (min-width: 1024px) {
  .section-katalog {
    padding: 22px 24px 24px;
  }
}

.katalog-header {
  display: flex;
  flex-direction: column;
  gap: 6px;
  margin-bottom: 14px;
}

@media (min-width: 640px) {
  .katalog-header {
    flex-direction: row;
    align-items: flex-end;
    justify-content: space-between;
    margin-bottom: 18px;
  }
}

.section-subtag {
  font-size: 11px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  color: #059669;
}

.section-heading {
  font-size: 21px;
  font-weight: 800;
  color: #09090B;
  letter-spacing: -0.02em;
  margin-top: 2px;
}

@media (min-width: 640px) {
  .section-heading {
    font-size: 24px;
  }
}

@media (min-width: 1024px) {
  .section-heading {
    font-size: 26px;
    margin-top: 3px;
  }
}

.katalog-notice {
  font-size: 12px;
  color: #71717A;
  max-width: 400px;
  line-height: 1.45;
}

.products-grid {
  display: grid;
  grid-template-columns: 1fr;
  gap: 14px;
}

@media (min-width: 640px) {
  .products-grid {
    grid-template-columns: repeat(2, 1fr);
  }
}

@media (min-width: 1024px) {
  .products-grid {
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: 18px;
  }
}

.product-card {
  background-color: #ffffff;
  border-radius: 16px;
  border: 1px solid rgba(228, 228, 231, 0.9);
  overflow: hidden;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.03);
  transition: transform 180ms ease, box-shadow 180ms ease;
  display: flex;
  flex-direction: column;
  min-width: 0;
  cursor: pointer;
}

.product-card:focus-visible {
  outline: 3px solid rgba(5, 150, 105, 0.28);
  outline-offset: 2px;
}

.product-card:hover {
  transform: translateY(-2px);
  box-shadow: 0 6px 18px -4px rgba(0, 0, 0, 0.08);
}

.product-thumb-wrap {
  position: relative;
  aspect-ratio: 4 / 3;
  width: 100%;
  background: linear-gradient(145deg, #F9FAFB 0%, #F4F4F5 100%);
  overflow: hidden;
}

.product-img {
  width: 100%;
  height: 100%;
  padding: 12px 28px 10px;
  object-fit: contain;
  object-position: center;
  transition: transform 250ms ease;
}

.product-placeholder {
  width: 100%;
  height: 100%;
  display: grid;
  place-items: center;
  padding: 10px 34px 8px;
  font-size: 20px;
  font-weight: 800;
  letter-spacing: 0.02em;
}

.product-stock-badge {
  position: absolute;
  left: 9px;
  top: 9px;
  display: inline-flex;
  align-items: center;
  min-height: 22px;
  padding: 3px 8px;
  border-radius: 9999px;
  font-size: 10.5px;
  font-weight: 800;
  color: #047857;
  background: rgba(236, 253, 245, 0.96);
  border: 1px solid rgba(167, 243, 208, 0.9);
}

.product-stock-badge.is-low {
  color: #A16207;
  background: rgba(254, 252, 232, 0.96);
  border-color: rgba(253, 230, 138, 0.95);
}

.product-stock-badge.is-empty {
  color: #BE123C;
  background: rgba(255, 241, 242, 0.96);
  border-color: rgba(254, 205, 211, 0.95);
}

.product-card:hover .product-img {
  transform: scale(1.04);
}

.product-badge {
  position: absolute;
  top: 9px;
  right: 9px;
  font-size: 10.5px;
  font-weight: 700;
  padding: 3px 9px;
  border-radius: 9999px;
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

.product-info {
  padding: 12px 14px 4px;
  min-height: 128px;
  display: flex;
  flex: 1;
  flex-direction: column;
}

.product-title-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  min-height: 38px;
  margin-bottom: 5px;
}

.product-title {
  font-size: 15px;
  font-weight: 700;
  color: #09090B;
  line-height: 1.25;
}

@media (min-width: 1024px) {
  .product-title {
    font-size: 16px;
  }
}

.product-short-pill {
  font-size: 10.5px;
  font-weight: 800;
  padding: 2px 6px;
  border-radius: 5px;
  flex-shrink: 0;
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
  font-size: 12px;
  color: #71717A;
  line-height: 1.42;
  min-height: 34px;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.product-price-row {
  display: flex;
  align-items: baseline;
  gap: 4px;
  margin-top: auto;
  padding-top: 9px;
}

.product-price-row strong {
  color: #047857;
  font-size: 15px;
  font-weight: 800;
}

.product-price-row span {
  color: #71717A;
  font-size: 11px;
}

.product-card-footer {
  padding: 10px 14px;
  margin-top: 8px;
  border-top: 1px solid #F4F4F5;
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.product-footer-label {
  font-size: 11px;
  font-weight: 500;
  color: #A1A1AA;
}

.product-login-note {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  color: #047857;
  font-size: 11px;
  font-weight: 700;
}

.catalog-state-grid {
  display: grid;
  grid-template-columns: 1fr;
  gap: 14px;
}

@media (min-width: 640px) {
  .catalog-state-grid {
    grid-template-columns: repeat(2, 1fr);
  }
}

@media (min-width: 1024px) {
  .catalog-state-grid {
    grid-template-columns: repeat(3, 1fr);
  }
}

.product-skeleton {
  aspect-ratio: 0.96 / 1;
  border-radius: 16px;
  border: 1px solid #E4E4E7;
  background: linear-gradient(100deg, #F4F4F5 20%, #FAFAFA 40%, #F4F4F5 60%);
  background-size: 200% 100%;
  animation: catalog-shimmer 1.25s linear infinite;
}

.catalog-state {
  min-height: 180px;
  border: 1px dashed #D4D4D8;
  border-radius: 16px;
  background: #FAFAFA;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 6px;
  text-align: center;
  padding: 24px;
  color: #71717A;
  font-size: 12px;
}

.catalog-state strong {
  color: #18181B;
  font-size: 15px;
}

.catalog-retry-btn {
  margin-top: 8px;
  border: 0;
  border-radius: 9999px;
  background: #059669;
  color: #fff;
  font-weight: 700;
  padding: 8px 14px;
  cursor: pointer;
}

@keyframes catalog-shimmer {
  to {
    background-position-x: -200%;
  }
}

.product-login-note {
  font-size: 12px;
  font-weight: 600;
  color: #71717A;
  display: inline-flex;
  align-items: center;
}

/* ==========================================================================
   4. ALUR PEMESANAN (BENTO DARK TIGHT SPACING)
   ========================================================================== */
.section-alur {
  max-width: 1140px;
  margin: 0 auto;
  padding: 18px 12px;
}

@media (min-width: 640px) {
  .section-alur {
    padding: 22px 18px;
  }
}

@media (min-width: 1024px) {
  .section-alur {
    padding: 22px 24px;
  }
}

.bento-dark-box {
  background-color: #09090B;
  color: #ffffff;
  border-radius: 18px;
  padding: 18px 14px;
  box-shadow: 0 10px 24px -6px rgba(0, 0, 0, 0.2);
}

@media (min-width: 640px) {
  .bento-dark-box {
    padding: 22px 20px;
    border-radius: 20px;
  }
}

@media (min-width: 1024px) {
  .bento-dark-box {
    padding: 24px 26px;
    border-radius: 24px;
  }
}

.bento-intro {
  max-width: 500px;
  margin-bottom: 14px;
}

@media (min-width: 1024px) {
  .bento-intro {
    margin-bottom: 16px;
  }
}

.bento-subtag {
  font-size: 11px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  color: #34D399;
}

.bento-title {
  font-size: 21px;
  font-weight: 800;
  letter-spacing: -0.02em;
  margin-top: 2px;
}

@media (min-width: 640px) {
  .bento-title {
    font-size: 24px;
  }
}

@media (min-width: 1024px) {
  .bento-title {
    font-size: 26px;
    margin-top: 3px;
  }
}

.bento-desc {
  font-size: 12px;
  color: #A1A1AA;
  margin-top: 4px;
  line-height: 1.42;
}

.steps-grid {
  display: grid;
  grid-template-columns: 1fr;
  gap: 10px;
}

@media (min-width: 640px) {
  .steps-grid {
    grid-template-columns: repeat(2, 1fr);
    gap: 12px;
  }
}

@media (min-width: 1024px) {
  .steps-grid {
    grid-template-columns: repeat(4, 1fr);
    gap: 14px;
  }
}

.step-card {
  background-color: #18181B;
  border: 1px solid rgba(63, 63, 70, 0.6);
  border-radius: 12px;
  padding: 14px 12px;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  transition: border-color 150ms ease;
}

@media (min-width: 1024px) {
  .step-card {
    border-radius: 14px;
    padding: 16px 16px;
  }
}

.step-card:hover {
  border-color: rgba(52, 211, 153, 0.4);
}

.step-num-pill {
  display: inline-block;
  font-family: monospace;
  font-size: 10px;
  font-weight: 700;
  color: #34D399;
  background-color: rgba(16, 185, 129, 0.12);
  border: 1px solid rgba(16, 185, 129, 0.25);
  padding: 2px 6px;
  border-radius: 5px;
  margin-bottom: 8px;
}

.step-title {
  font-size: 14px;
  font-weight: 700;
  color: #ffffff;
  margin-bottom: 3px;
}

@media (min-width: 1024px) {
  .step-title {
    font-size: 15px;
  }
}

.step-desc {
  font-size: 11.5px;
  color: #A1A1AA;
  line-height: 1.42;
}

/* ==========================================================================
   5. OPERASIONAL & KEBIJAKAN (TIGHT SPACING)
   ========================================================================== */
.section-operasional {
  max-width: 1140px;
  margin: 0 auto;
  padding: 18px 12px;
}

@media (min-width: 640px) {
  .section-operasional {
    padding: 22px 18px;
  }
}

@media (min-width: 1024px) {
  .section-operasional {
    padding: 22px 24px;
  }
}

.operasional-grid {
  display: grid;
  grid-template-columns: 1fr;
  gap: 14px;
}

@media (min-width: 768px) {
  .operasional-grid {
    grid-template-columns: 1fr 1fr;
    gap: 18px;
  }
}

.info-card {
  background-color: #ffffff;
  border-radius: 16px;
  border: 1px solid rgba(228, 228, 231, 0.9);
  padding: 16px 14px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.03);
  display: flex;
  flex-direction: column;
  justify-content: space-between;
}

@media (min-width: 1024px) {
  .info-card {
    border-radius: 20px;
    padding: 20px 20px;
  }
}

.card-meta-tag {
  font-size: 11px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  color: #A1A1AA;
}

.card-title-lg {
  font-size: 17px;
  font-weight: 800;
  color: #09090B;
  margin-top: 2px;
  margin-bottom: 10px;
}

@media (min-width: 1024px) {
  .card-title-lg {
    font-size: 19px;
    margin-bottom: 12px;
  }
}

.info-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.info-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 8px 11px;
  border-radius: 10px;
  background-color: #F8FAFC;
  border: 1px solid #F1F5F9;
}

.info-lbl {
  font-size: 12px;
  font-weight: 500;
  color: #64748B;
}

.block-lbl {
  display: block;
  margin-bottom: 2px;
}

.info-val-badge {
  font-size: 11.5px;
  font-weight: 700;
  color: #09090B;
  background-color: #ffffff;
  padding: 2px 8px;
  border-radius: 6px;
  border: 1px solid #E2E8F0;
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.03);
}

.info-val-bold {
  font-size: 12px;
  font-weight: 700;
  color: #09090B;
}

.info-block {
  padding: 8px 11px;
  border-radius: 10px;
  background-color: #F8FAFC;
  border: 1px solid #F1F5F9;
}

.info-val-text {
  font-size: 12px;
  font-weight: 600;
  color: #1E293B;
}

.info-val-link {
  display: block;
  font-size: 12px;
  font-weight: 600;
  color: #047857;
  line-height: 1.55;
  text-decoration: none;
  text-underline-offset: 3px;
}

.info-val-link:hover {
  text-decoration: underline;
  line-height: 1.38;
}

/* SUBSIDI CARD */
.subsidi-card {
  background-color: rgba(255, 247, 237, 0.85);
  border-radius: 16px;
  border: 1px solid rgba(254, 215, 170, 0.9);
  padding: 16px 14px;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
}

@media (min-width: 1024px) {
  .subsidi-card {
    border-radius: 20px;
    padding: 20px 20px;
  }
}

.subsidi-pill {
  display: inline-flex;
  align-items: center;
  background-color: #FFEDD5;
  color: #9A3412;
  font-size: 10.5px;
  font-weight: 700;
  padding: 2px 9px;
  border-radius: 9999px;
  margin-bottom: 8px;
}

.subsidi-intro {
  font-size: 12px;
  color: #57534E;
  line-height: 1.42;
  margin-bottom: 10px;
}

.subsidi-points {
  list-style: none;
  padding: 0;
  margin: 0;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.subsidi-point {
  display: flex;
  align-items: flex-start;
  gap: 7px;
  font-size: 12px;
  color: #44403C;
  line-height: 1.38;
}

.num-circle {
  width: 17px;
  height: 17px;
  border-radius: 9999px;
  background-color: #FED7AA;
  color: #9A3412;
  font-weight: 700;
  font-size: 10px;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  margin-top: 1px;
}

/* ==========================================================================
   6. QUICK DEMO ACCESS BAR (TIGHT SPACING)
   ========================================================================== */
.section-quick-access {
  max-width: 1140px;
  margin: 0 auto;
  padding: 0 12px 18px;
}

@media (min-width: 640px) {
  .section-quick-access {
    padding: 0 18px 20px;
  }
}

@media (min-width: 1024px) {
  .section-quick-access {
    padding: 0 24px 22px;
  }
}

.quick-access-box {
  background-color: #ffffff;
  border: 1px dashed #CBD5E1;
  border-radius: 14px;
  padding: 12px 12px;
}

@media (min-width: 1024px) {
  .quick-access-box {
    border-radius: 16px;
    padding: 14px 18px;
  }
}

.quick-access-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 8px;
  flex-wrap: wrap;
}

.quick-access-title {
  font-size: 11px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  color: #475569;
}

.quick-access-hint {
  font-size: 10.5px;
  color: #94A3B8;
}

.quick-access-links {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.quick-pill-btn {
  background-color: #F1F5F9;
  border: 1px solid #E2E8F0;
  color: #1E293B;
  font-size: 11px;
  font-weight: 600;
  padding: 6px 10px;
  border-radius: 8px;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  gap: 4px;
  transition: all 150ms ease;
  min-height: 32px;
}

.quick-pill-btn:hover {
  background-color: #059669;
  border-color: #059669;
  color: #ffffff;
}

.quick-pill-link {
  background-color: #ffffff;
  border: 1px solid #E2E8F0;
  color: #334155;
  font-size: 11px;
  font-weight: 600;
  padding: 6px 10px;
  border-radius: 8px;
  text-decoration: none;
  transition: all 150ms ease;
  min-height: 32px;
  display: inline-flex;
  align-items: center;
}

.quick-pill-link:hover {
  background-color: #F8FAFC;
  border-color: #059669;
  color: #059669;
}

.pill-role-icon {
  font-size: 10.5px;
}

/* ==========================================================================
   7. FOOTER
   ========================================================================== */
.landing-footer {
  border-top: 1px solid #E4E4E7;
  background: linear-gradient(135deg, #F8FAFC 0%, #ECFDF5 100%);
  padding: 24px 12px 16px;
  margin-top: 0;
}

@media (min-width: 768px) {
  .landing-footer {
    padding: 20px 24px;
  }
}

.footer-inner {
  max-width: 1140px;
  margin: 0 auto;
  display: flex;
  flex-direction: column;
  gap: 18px;
  font-size: 11.5px;
  color: #71717A;
}

@media (min-width: 768px) {
  .footer-inner {
    display: grid;
    grid-template-columns: 220px 1fr;
    align-items: start;
  }
}

.footer-brand-block {
  display: grid;
  gap: 6px;
}

.footer-brand-block p {
  max-width: 220px;
  line-height: 1.55;
}

.footer-brand-title {
  font-weight: 700;
  color: #09090B;
  font-size: 14px;
}

.footer-info-grid {
  display: grid;
  grid-template-columns: 1fr;
  gap: 10px;
}

.footer-info-link {
  display: flex;
  flex-direction: column;
  gap: 3px;
  color: #64748B;
  text-decoration: none;
  line-height: 1.45;
}

.footer-info-link strong {
  color: #047857;
  font-size: 11px;
}

a.footer-info-link:hover span {
  color: #059669;
  text-decoration: underline;
  text-underline-offset: 3px;
}

.footer-bottom {
  grid-column: 1 / -1;
  border-top: 1px solid #D1FAE5;
  padding-top: 12px;
  display: flex;
  flex-direction: column;
  gap: 4px;
  color: #94A3B8;
  font-size: 10.5px;
}

@media (min-width: 640px) {
  .footer-info-grid {
    grid-template-columns: 1.8fr 0.8fr 0.8fr 0.8fr;
  }

  .footer-bottom {
    flex-direction: row;
    justify-content: space-between;
  }
}

/* ==========================================================================
   8. MODAL AUTH DIALOG (MODAL LOGIN & DEMO DRAWER)
   ========================================================================== */
.modal-backdrop-layer,
.modal-overlay {
  position: fixed;
  inset: 0;
  z-index: 50;
  background-color: rgba(9, 9, 11, 0.65);
  backdrop-filter: blur(4px);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 14px;
}

.modal-dialog-box {
  background-color: #ffffff;
  border-radius: 18px;
  max-width: 390px;
  width: 100%;
  padding: 20px 16px;
  box-shadow: 0 20px 40px -10px rgba(0, 0, 0, 0.25);
  border: 1px solid #E4E4E7;
  position: relative;
  animation: modalScale 160ms ease-out;
}

@media (min-width: 640px) {
  .modal-dialog-box {
    padding: 24px 22px;
    border-radius: 20px;
  }
}

@keyframes modalScale {
  from {
    opacity: 0;
    transform: scale(0.96) translateY(5px);
  }
  to {
    opacity: 1;
    transform: scale(1) translateY(0);
  }
}

.modal-header-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 4px;
}

.modal-heading {
  font-size: 18px;
  font-weight: 800;
  color: #09090B;
  letter-spacing: -0.02em;
}

.btn-close-modal {
  width: 28px;
  height: 28px;
  border-radius: 9999px;
  background-color: #F4F4F5;
  color: #71717A;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 12px;
  font-weight: 700;
  cursor: pointer;
  border: none;
  transition: all 150ms ease;
}

.btn-close-modal:hover {
  background-color: #E4E4E7;
  color: #09090B;
}

.modal-subtext {
  font-size: 12px;
  color: #71717A;
  margin-bottom: 14px;
  line-height: 1.35;
}

.modal-alert-error {
  display: flex;
  align-items: flex-start;
  gap: 7px;
  padding: 9px 11px;
  border-radius: 9px;
  background-color: #FEF2F2;
  border: 1px solid #FCA5A5;
  color: #B91C1C;
  font-size: 11.5px;
  margin-bottom: 12px;
  line-height: 1.35;
}

.alert-icon {
  font-size: 13px;
  flex-shrink: 0;
}

.modal-form {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.form-control-wrap {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.form-label {
  font-size: 11.5px;
  font-weight: 700;
  color: #3F3F46;
}

.password-label-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.btn-toggle-eye {
  font-size: 11px;
  font-weight: 600;
  color: #059669;
  background: none;
  border: none;
  cursor: pointer;
}

.form-input {
  width: 100%;
  padding: 9px 12px;
  font-size: 13px;
  background-color: #F8FAFC;
  border-radius: 10px;
  border: 1px solid #E2E8F0;
  color: #0F172A;
  transition: all 150ms ease;
  box-sizing: border-box;
}

.form-input:focus {
  background-color: #ffffff;
  outline: none;
  border-color: #059669;
  box-shadow: 0 0 0 3px rgba(5, 150, 105, 0.15);
}

.btn-submit-login {
  width: 100%;
  background-color: #09090B;
  color: #ffffff;
  font-weight: 600;
  padding: 10px;
  border-radius: 10px;
  font-size: 13px;
  border: none;
  cursor: pointer;
  transition: background-color 150ms ease;
  margin-top: 2px;
  min-height: 42px;
}

.btn-submit-login:hover:not(:disabled) {
  background-color: #059669;
}

.btn-submit-login:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.demo-login-drawer {
  margin-top: 14px;
  padding-top: 12px;
  border-top: 1px dashed #E4E4E7;
}

.demo-drawer-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 7px;
}

.demo-tag {
  font-size: 10px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  color: #71717A;
}

.demo-hint {
  font-size: 10px;
  color: #A1A1AA;
}

.demo-buttons-row {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 6px;
}

.btn-demo-chip {
  background-color: #F4F4F5;
  border: 1px solid #E4E4E7;
  color: #27272A;
  font-size: 11px;
  font-weight: 600;
  padding: 7px 4px;
  border-radius: 8px;
  cursor: pointer;
  text-align: center;
  transition: all 150ms ease;
  min-height: 38px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.btn-demo-chip:hover:not(:disabled) {
  background-color: #E4E4E7;
  color: #09090B;
}

.btn-demo-chip:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.demo-login-subnote {
  margin-top: 5px;
  font-size: 10px;
  text-align: center;
  color: #A1A1AA;
}

.modal-footer-nav {
  margin-top: 14px;
  padding-top: 10px;
  border-top: 1px solid #F4F4F5;
  text-align: center;
  font-size: 11px;
  color: #71717A;
  display: flex;
  flex-direction: column;
  gap: 5px;
}

.link-full-page {
  font-weight: 600;
  color: #27272A;
  text-decoration: underline;
  text-underline-offset: 3px;
}

.link-full-page:hover {
  color: #059669;
}

.register-prompt {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 4px;
}

.link-register {
  font-weight: 700;
  color: #059669;
  text-decoration: none;
}

.link-register:hover {
  text-decoration: underline;
}

/* ==========================================================================
   9. SCROLL-REVEAL & ENTRANCE ANIMATIONS
   Lightweight CSS-only animations triggered by Intersection Observer
   ========================================================================== */

/* ── Hero entrance: staggered fade-in + slide-up on page load ── */
.anim-hero-entrance {
  /* Container – no visual change itself */
}

.anim-hero-item {
  opacity: 0;
  transform: translateY(18px);
  animation: heroFadeUp 0.6s cubic-bezier(0.22, 1, 0.36, 1) forwards;
  animation-delay: var(--hero-delay, 0s);
}

@keyframes heroFadeUp {
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

/* ── Hero image: scale-in with fade ── */
.anim-hero-image {
  opacity: 0;
  transform: scale(0.95) translateY(12px);
  animation: heroImageIn 0.7s cubic-bezier(0.22, 1, 0.36, 1) 0.35s forwards;
}

@keyframes heroImageIn {
  to {
    opacity: 1;
    transform: scale(1) translateY(0);
  }
}

/* ── Entrance animation saat paint pertama (SSR) ── */
/*
 * Elemen .anim-enter sudah dianimasikan browser sejak HTML pertama kali
 * dilukis. Tidak menunggu JS/hydration, jadi tidak ada kedip dan animasi
 * selalu terlihat. Tanpa JS pun animasi tetap jalan lalu berhenti di
 * state akhir (terlihat).
 */
.anim-enter {
  animation: revealUp 0.5s cubic-bezier(0.22, 1, 0.36, 1) backwards;
  animation-delay: calc(0.04s + var(--stagger-index, 0) * 0.07s);
}

/* ── Scroll-reveal untuk elemen yang saat load masih di bawah viewport ── */
/* DEFAULT: konten SELALU TERLIHAT — animasi hanya setelah JS siap */
.anim-ready .anim-reveal:not([data-visible="true"]) {
  opacity: 0;
  transform: translateY(16px);
}

.anim-reveal[data-visible="true"] {
  animation: revealUp 0.5s cubic-bezier(0.22, 1, 0.36, 1) backwards;
  animation-delay: calc(var(--stagger-index, 0) * 0.07s);
}

@keyframes revealUp {
  from {
    opacity: 0;
    transform: translateY(16px);
  }

  to {
    opacity: 1;
    transform: translateY(0);
  }
}

/* ── Hover lift for step-card (enhanced) ── */
.step-card {
  transition: border-color 150ms ease, transform 200ms ease, box-shadow 200ms ease;
}

.step-card:hover {
  border-color: rgba(52, 211, 153, 0.4);
  transform: translateY(-3px);
  box-shadow: 0 8px 20px -4px rgba(52, 211, 153, 0.15);
}

/* ── Info card and subsidi card hover lift ── */
.info-card,
.subsidi-card {
  transition: transform 200ms ease, box-shadow 200ms ease;
}

.info-card:hover {
  transform: translateY(-2px);
  box-shadow: 0 6px 18px -4px rgba(0, 0, 0, 0.08);
}

.subsidi-card:hover {
  transform: translateY(-2px);
  box-shadow: 0 6px 18px -4px rgba(234, 179, 8, 0.12);
}

/* ── Smooth gradient shimmer on hero heading ── */
.text-gradient {
  background-size: 200% auto;
  animation: gradientShimmer 4s ease-in-out infinite;
}

@keyframes gradientShimmer {
  0%, 100% { background-position: 0% center; }
  50% { background-position: 100% center; }
}

/* ── Subtle float for hero badge ping ── */
.hero-badge {
  transition: transform 200ms ease;
}

.hero-badge:hover {
  transform: translateY(-1px);
}

/* ── Respect reduced motion ── */
@media (prefers-reduced-motion: reduce) {
  .anim-hero-item,
  .anim-hero-image {
    opacity: 1 !important;
    transform: none !important;
    animation: none !important;
    transition: none !important;
  }

  .anim-ready .anim-reveal:not([data-visible="true"]) {
    opacity: 1 !important;
    transform: none !important;
  }

  .anim-enter,
  .anim-reveal[data-visible="true"] {
    animation: none !important;
  }

  .anim-reveal {
    transition: none !important;
  }

  .text-gradient {
    animation: none !important;
  }

  .step-card,
  .product-card,
  .info-card,
  .subsidi-card {
    transition: none !important;
  }
}
</style>
