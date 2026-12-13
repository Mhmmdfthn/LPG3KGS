<script setup lang="ts">
import { formatRupiah, formatQuantity } from '~/composables/useFormatters'

definePageMeta({
  layout: 'retailer'
})

const {
  cart,
  cartCount,
  updateCartQty,
  removeFromCart,
  clearCart,
  createOrder,
  syncCartWithProducts
} = useOrders()

const { products, loaded: productsLoaded, ensureLoaded } = useProducts()

// Stok pengecer berasal dari master produk; muat sekali sebelum validasi.
onMounted(async () => {
  await ensureLoaded().catch(() => {})
  syncCartWithProducts()
})

const { currentUser } = useAuth()
const { showSuccess, showError, showWarning } = useNotification()
const { getVisual, handleImageError } = useProductVisuals()

// ─── Pilihan Pengambilan & Rencana Pembayaran ────────────────────
const deliveryMethod = ref<'DELIVERY' | 'PICKUP'>('PICKUP')
const deliveryAddress = ref('')
const deliveryNote = ref('')
const paymentPlan = ref<'TUNAI' | 'TRANSFER' | 'BON'>('TUNAI')
const saveAddress = ref(true)
const deliveryAddressError = ref('')

// Alamat default profil pengecer menjadi isian awal saat memilih diantar.
watch(currentUser, (user) => {
  if (user?.address && !deliveryAddress.value) deliveryAddress.value = user.address
}, { immediate: true })
watch(deliveryAddress, (value) => {
  if (deliveryAddressError.value && value.trim().length >= 5) deliveryAddressError.value = ''
})

const deliveryMethodLabel = computed(() =>
  deliveryMethod.value === 'DELIVERY' ? 'Dikirim dari Pihak Pangkalan' : 'Ambil Sendiri di Pangkalan'
)
const paymentPlanLabel = computed(() => ({
  TUNAI: 'Tunai (saat serah-terima)',
  TRANSFER: 'Transfer Bank Manual',
  BON: 'Bon / Bayar Bertahap'
}[paymentPlan.value]))

// ─── Modal States ─────────────────────────────────────────────────
const isConfirmSubmitOpen = ref(false)
const isConfirmClearOpen = ref(false)
const isSubmittingOrder = ref(false)
const selectedProductIds = ref<string[]>([])

watch(cart, (items, previousItems = []) => {
  const currentIds = new Set(items.map(item => item.product_id))
  const previousIds = new Set(previousItems.map(item => item.product_id))
  selectedProductIds.value = selectedProductIds.value.filter(id => currentIds.has(id))

  for (const item of items) {
    if (!previousIds.has(item.product_id) && !selectedProductIds.value.includes(item.product_id)) {
      selectedProductIds.value.push(item.product_id)
    }
  }
}, { deep: true, immediate: true })

// Item keranjang dengan validasi stok terkini
const cartItemsWithStock = computed(() => {
  return cart.value.map(item => {
    const product = products.value.find(p => p.id === item.product_id)
    const available = product ? Number(product.available_qty ?? 0) : 0
    return {
      ...item,
      available_qty: available,
      stock_known: !!product,
      is_missing: productsLoaded.value && !product,
      subtotal: item.price * item.quantity,
      is_exceeded: !!product && item.quantity > available,
      is_out_of_stock: !!product && available <= 0
    }
  })
})

const selectedCartItems = computed(() =>
  cartItemsWithStock.value.filter(item => selectedProductIds.value.includes(item.product_id))
)
const selectedCartCount = computed(() =>
  selectedCartItems.value.reduce((total, item) => total + item.quantity, 0)
)
const selectedCartTotal = computed(() =>
  selectedCartItems.value.reduce((total, item) => total + item.subtotal, 0)
)
const allItemsSelected = computed(() =>
  cartItemsWithStock.value.length > 0 && selectedCartItems.value.length === cartItemsWithStock.value.length
)

// Apakah ada item yang kuantitasnya melebihi stok yang tersedia saat ini
const hasStockConflict = computed(() => {
  return selectedCartItems.value.some(item => item.is_exceeded || item.is_out_of_stock || item.is_missing)
})

function toggleSelectAll() {
  selectedProductIds.value = allItemsSelected.value
    ? []
    : cartItemsWithStock.value.map(item => item.product_id)
}

function toggleItemSelection(productId: string) {
  selectedProductIds.value = selectedProductIds.value.includes(productId)
    ? selectedProductIds.value.filter(id => id !== productId)
    : [...selectedProductIds.value, productId]
}

async function handleQtyChange(productId: string, newQty: number, maxAvailable: number) {
  const row = cartItemsWithStock.value.find(item => item.product_id === productId)
  if (!row?.stock_known) {
    showWarning('Stok produk masih dimuat. Coba lagi sebentar.')
    return
  }
  if (newQty < 1) {
    try {
      await removeFromCart(productId)
      showWarning('Produk dihapus dari keranjang.')
    } catch (e: unknown) {
      showError(e instanceof Error ? e.message : 'Gagal menghapus produk.')
    }
    return
  }
  if (newQty > maxAvailable) {
    showError(`Kuantitas melebihi stok tersedia (${maxAvailable} ${row.size_kg === null ? 'unit' : 'tabung'}).`)
    return
  }
  try {
    await updateCartQty(productId, newQty)
  } catch (e: unknown) {
    showError(e instanceof Error ? e.message : 'Gagal memperbarui kuantitas.')
  }
}

async function handleRemoveItem(productId: string, productName: string) {
  try {
    await removeFromCart(productId)
    showSuccess(`${productName} dihapus dari keranjang.`)
  } catch (e: unknown) {
    showError(e instanceof Error ? e.message : 'Gagal menghapus produk dari keranjang.')
  }
}

async function handleClearCartConfirm() {
  try {
    await clearCart()
    isConfirmClearOpen.value = false
    showSuccess('Keranjang belanja berhasil dikosongkan.')
  } catch (e: unknown) {
    showError(e instanceof Error ? e.message : 'Gagal mengosongkan keranjang.')
  }
}

function openOrderConfirmation() {
  deliveryAddressError.value = ''
  if (selectedCartItems.value.length === 0) {
    showError('Pilih minimal satu produk untuk melanjutkan.')
    return
  }
  if (hasStockConflict.value) {
    showError('Ada produk terpilih yang melebihi stok tersedia. Sesuaikan kuantitas terlebih dahulu.')
    return
  }
  if (deliveryMethod.value === 'DELIVERY' && deliveryAddress.value.trim().length < 5) {
    deliveryAddressError.value = 'Alamat pengantaran wajib diisi minimal 5 karakter.'
    showError('Lengkapi alamat pengantaran sebelum melanjutkan ke konfirmasi.')
    return
  }
  isConfirmSubmitOpen.value = true
}

async function handleSubmitOrder() {
  if (isSubmittingOrder.value) return
  if (deliveryMethod.value === 'DELIVERY' && deliveryAddress.value.trim().length < 5) {
    deliveryAddressError.value = 'Alamat pengantaran wajib diisi minimal 5 karakter.'
    isConfirmSubmitOpen.value = false
    return
  }

  isSubmittingOrder.value = true
  try {
    const newOrder = await createOrder({
      delivery_method: deliveryMethod.value,
      delivery_address: deliveryMethod.value === 'DELIVERY' ? deliveryAddress.value.trim() : undefined,
      delivery_note: deliveryNote.value.trim() || undefined,
      preferred_payment_method: paymentPlan.value,
      save_address: deliveryMethod.value === 'DELIVERY' ? saveAddress.value : undefined
    }, selectedCartItems.value.map(item => item.product_id))
    isConfirmSubmitOpen.value = false

    showSuccess(
      `Pesanan ${newOrder.number} berhasil diajukan! Status saat ini: MENUNGGU KONFIRMASI.`,
      'Pesanan Berhasil Diajukan'
    )

    // Arahkan ke rincian pesanan yang baru diajukan.
    await navigateTo(`/retailer/orders/${newOrder.id}`)
  } catch (e: unknown) {
    showError(e instanceof Error ? e.message : 'Gagal mengajukan pesanan.')
  } finally {
    isSubmittingOrder.value = false
  }
}
</script>

<template>
  <div class="retailer-cart-page">
    <!-- Header -->
    <div class="cart-header">
      <div class="cart-header-left">
        <NuxtLink to="/retailer/catalog" class="back-icon-btn" aria-label="Kembali ke Katalog" title="Kembali ke Katalog">
          <AppIcon name="arrow-left" size="18" />
        </NuxtLink>
        <div>
        <h1 class="page-title"><AppIcon name="shopping-bag" /> Keranjang Saya <span class="cart-count-badge">{{ cartCount }}</span></h1>
          <p class="page-desc">
            Periksa kembali rincian tabung gas sebelum mengajukan pesanan ke pangkalan.
          </p>
        </div>
      </div>

      <NuxtLink to="/retailer/catalog">
        <BaseButton variant="secondary" size="sm"><AppIcon name="arrow-left" size="14" /> Kembali ke Katalog</BaseButton>
      </NuxtLink>
    </div>

    <!-- Empty State -->
    <div v-if="cart.length === 0" class="empty-cart-card">
      <EmptyState
        title="Keranjang Belanja Masih Kosong"
        description="Anda belum menambahkan tabung gas ke dalam keranjang belanja."
      >
        <template #actions>
          <NuxtLink to="/retailer/catalog">
            <BaseButton variant="primary">Jelajahi Katalog Produk</BaseButton>
          </NuxtLink>
        </template>
      </EmptyState>
    </div>

    <!-- Cart Layout with Items & Summary -->
    <div v-else class="cart-layout">
      <!-- Item List Section -->
      <div class="cart-items-section">
        <!-- Stock Conflict Warning Banner -->
        <div v-if="hasStockConflict" class="conflict-alert">
          <span class="alert-icon"><AppIcon name="alert-triangle" /></span>
          <div>
            <strong>Peringatan Ketersediaan Stok:</strong> Produk yang dipilih melebihi stok tersedia
            di pangkalan. Harap sesuaikan kuantitas agar dapat mengajukan pesanan.
          </div>
        </div>

        <div class="items-card">
          <div class="card-header-row">
            <label class="select-all-control">
              <input
                type="checkbox"
                :checked="allItemsSelected"
                aria-label="Pilih semua produk"
                @change="toggleSelectAll"
              >
              <span class="select-all-copy">
                <span class="store-heading-mobile">Pangkalan LPG Berkah Jaya</span>
                <span class="store-heading-desktop">Daftar Produk ({{ cartItemsWithStock.length }} jenis)</span>
                <span class="selected-count">{{ selectedCartItems.length }} dari {{ cartItemsWithStock.length }} produk dipilih</span>
              </span>
            </label>
            <button
              type="button"
              class="clear-btn"
              @click="isConfirmClearOpen = true"
            >
              Kosongkan Keranjang
            </button>
          </div>

          <div class="cart-items-list">
            <div
              v-for="item in cartItemsWithStock"
              :key="item.product_id"
              :class="['cart-item-row', { 'has-error': item.is_exceeded || item.is_out_of_stock || item.is_missing }]"
            >
              <label class="item-select-control">
                <input
                  type="checkbox"
                  :checked="selectedProductIds.includes(item.product_id)"
                  :aria-label="`Pilih ${item.product_name}`"
                  @change="toggleItemSelection(item.product_id)"
                >
              </label>
              <div class="item-main-group">
                <NuxtLink :to="`/retailer/catalog/${item.product_id}`" class="item-thumb-wrap" :aria-label="item.product_name">
                  <img
                    v-if="getVisual(item.size_kg, item.product_name).image"
                    :src="getVisual(item.size_kg, item.product_name).image"
                    :alt="item.product_name"
                    class="item-thumb-img"
                    @error="handleImageError($event, { size_kg: item.size_kg, name: item.product_name })"
                  />
                  <span v-else class="item-thumb-fallback">{{ getVisual(item.size_kg, item.product_name).shortLabel }}</span>
                </NuxtLink>

                <div class="item-info">
                  <div class="item-badge-title">
                    <span class="size-pill">{{ item.size_kg === null ? 'Aksesoris' : `${item.size_kg} kg` }}</span>
                    <h3 class="item-name">{{ item.product_name }}</h3>
                  </div>
                  <div class="item-price-unit">
                    {{ formatRupiah(item.price) }} / {{ item.size_kg === null ? 'unit' : 'tabung' }}
                  </div>
                  <div class="item-stock-notice">
                    Stok pangkalan tersedia:
                    <strong v-if="!item.stock_known && !item.is_missing" class="text-muted">memuat…</strong>
                    <strong v-else :class="{ 'text-danger': item.is_out_of_stock || item.is_missing }">
                      {{ item.is_missing ? 'tidak tersedia' : formatQuantity(item.available_qty, item.size_kg === null ? 'unit' : 'tabung') }}
                    </strong>
                  </div>
                  <div v-if="item.is_exceeded" class="item-error-msg">
                    <AppIcon name="alert-triangle" /> Kuantitas dipesan ({{ item.quantity }}) melebihi stok tersedia ({{ item.available_qty }}).
                  </div>
                  <div v-else-if="item.is_missing" class="item-error-msg">
                    <AppIcon name="alert-triangle" /> Produk ini sudah tidak tersedia di katalog. Hapus dari keranjang untuk melanjutkan.
                  </div>
                </div>
              </div>

              <div class="item-actions">
                <div class="qty-counter">
                  <button
                    type="button"
                    class="qty-btn"
                    title="Kurangi"
                    @click="handleQtyChange(item.product_id, item.quantity - 1, item.available_qty)"
                  >
                    −
                  </button>
                  <span class="qty-num">{{ item.quantity }}</span>
                  <button
                    type="button"
                    class="qty-btn"
                    :disabled="!item.stock_known || item.quantity >= item.available_qty"
                    title="Tambah"
                    @click="handleQtyChange(item.product_id, item.quantity + 1, item.available_qty)"
                  >
                    +
                  </button>
                </div>

                <div class="subtotal-cell">
                  <span class="subtotal-label">Subtotal</span>
                  <span class="subtotal-value">{{ formatRupiah(item.subtotal) }}</span>
                </div>

                <button
                  type="button"
                  class="delete-btn"
                  title="Hapus item"
                  @click="handleRemoveItem(item.product_id, item.product_name)"
                >
                  <AppIcon name="trash" size="16" />
                </button>
              </div>
            </div>
          </div>
        </div>

        <!-- Panel Metode Pengambilan Barang -->
        <div class="checkout-panel">
          <div class="panel-heading">
            <h2 class="section-title"><AppIcon name="truck" /> Metode Pengambilan Barang</h2>
            <p class="panel-desc">Pilih apakah pesanan diantar oleh pangkalan atau diambil sendiri.</p>
          </div>

          <div class="choice-grid">
            <label :class="['choice-card', { selected: deliveryMethod === 'DELIVERY' }]">
              <input v-model="deliveryMethod" class="sr-only" type="radio" name="delivery_method" value="DELIVERY">
              <span class="choice-icon"><AppIcon name="truck" size="20" /></span>
              <span class="choice-body">
                <strong>Dikirim dari Pihak Pangkalan</strong>
                <small>Pesanan diantar ke alamat usaha Anda oleh armada pangkalan.</small>
              </span>
            </label>

            <label :class="['choice-card', { selected: deliveryMethod === 'PICKUP' }]">
              <input v-model="deliveryMethod" class="sr-only" type="radio" name="delivery_method" value="PICKUP">
              <span class="choice-icon"><AppIcon name="store" size="20" /></span>
              <span class="choice-body">
                <strong>Ambil Sendiri di Pangkalan</strong>
                <small>Anda mengambil dan membawa pulang tabung langsung dari pangkalan.</small>
              </span>
            </label>
          </div>

          <div v-if="deliveryMethod === 'DELIVERY'" class="choice-detail">
            <BaseTextarea
              v-model="deliveryAddress"
              label="Alamat Pengantaran Lengkap"
              placeholder="Contoh: Jl. Merdeka No. 10, RT 02/RW 03, Kel. Sukamaju, Kec. Cilodong"
              :rows="2"
              required
              :error-text="deliveryAddressError"
              helper-text="Sertakan patokan yang memudahkan petugas menemukan warung Anda."
            />
            <BaseCheckbox
              v-model="saveAddress"
              label="Simpan sebagai alamat default profil"
              description="Alamat akan otomatis terisi pada pesanan berikutnya."
            />
          </div>
          <div v-else class="pickup-note">
            <AppIcon name="info" size="16" />
            <span>
              Pengambilan dilakukan di pangkalan LPG. Konfirmasikan jam operasional kepada petugas
              dan bawa tabung kosong dalam jumlah yang sesuai saat mengambil pesanan.
            </span>
          </div>

          <BaseInput
            v-model="deliveryNote"
            :label="deliveryMethod === 'DELIVERY' ? 'Catatan Pengantaran (opsional)' : 'Catatan Pengambilan (opsional)'"
            :placeholder="deliveryMethod === 'DELIVERY' ? 'Contoh: Antar sebelum pukul 09.00 WIB...' : 'Contoh: Diambil sore hari sekitar pukul 16.00 WIB...'"
          />
        </div>

        <!-- Panel Rencana Pembayaran -->
        <div class="checkout-panel">
          <div class="panel-heading">
            <h2 class="section-title"><AppIcon name="wallet" /> Rencana Pembayaran</h2>
            <p class="panel-desc">
              Rencana ini menjadi informasi bagi petugas. Pembayaran resmi baru dicatat saat serah-terima
              atau melalui pencatatan pembayaran bon.
            </p>
          </div>

          <div class="choice-grid payment-choice-grid">
            <label :class="['choice-card', 'choice-card-compact', { selected: paymentPlan === 'TUNAI' }]">
              <input v-model="paymentPlan" class="sr-only" type="radio" name="payment_plan" value="TUNAI">
              <span class="choice-body">
                <strong>Tunai</strong>
                <small>Bayar tunai saat serah-terima (COD saat diantar atau di kasir pangkalan).</small>
              </span>
            </label>

            <label :class="['choice-card', 'choice-card-compact', { selected: paymentPlan === 'TRANSFER' }]">
              <input v-model="paymentPlan" class="sr-only" type="radio" name="payment_plan" value="TRANSFER">
              <span class="choice-body">
                <strong>Transfer Bank Manual</strong>
                <small>Transfer ke rekening pangkalan, tanpa verifikasi otomatis.</small>
              </span>
            </label>

            <label :class="['choice-card', 'choice-card-compact', { selected: paymentPlan === 'BON' }]">
              <input v-model="paymentPlan" class="sr-only" type="radio" name="payment_plan" value="BON">
              <span class="choice-body">
                <strong>Bon / Bayar Bertahap</strong>
                <small>Ajukan pencatatan bon atau DP sesuai persetujuan pangkalan.</small>
              </span>
            </label>
          </div>

          <div class="plan-note">
            <AppIcon name="info" size="16" />
            <span v-if="paymentPlan === 'TUNAI'">
              Siapkan pembayaran tunai penuh saat tabung diterima. Petugas mencatat pembayaran pada
              saat serah-terima selesai.
            </span>
            <span v-else-if="paymentPlan === 'TRANSFER'">
              Informasi rekening pangkalan diberikan petugas saat konfirmasi pesanan. Simpan bukti
              transfer dan tunjukkan kepada petugas saat serah-terima. Sistem tidak memverifikasi
              mutasi secara otomatis.
            </span>
            <span v-else>
              Bon diajukan sebagai rencana pembayaran. Saldo bon resmi, pembayaran awal, dan status
              pelunasan dihitung backend setelah serah-terima selesai.
            </span>
          </div>
        </div>
      </div>

      <!-- Order Summary & Checkout Section -->
      <div class="cart-summary-section">
        <div class="summary-card">
          <h2 class="summary-title">Ringkasan Pesanan</h2>

          <div class="summary-rows">
            <div class="summary-row">
              <span class="row-label">Total Kuantitas</span>
              <span class="row-value">{{ formatQuantity(selectedCartCount) }}</span>
            </div>
            <div class="summary-row">
              <span class="row-label">Jumlah Jenis Produk</span>
              <span class="row-value">{{ selectedCartItems.length }} jenis</span>
            </div>
            <div class="summary-row">
              <span class="row-label">Pemesan (Pengecer)</span>
              <span class="row-value text-right">
                {{ currentUser?.business_name || currentUser?.name || 'Pengecer Aktif' }}
              </span>
            </div>
            <div class="summary-row">
              <span class="row-label">Metode Pengambilan</span>
              <span class="row-value text-right">{{ deliveryMethodLabel }}</span>
            </div>
            <div v-if="deliveryMethod === 'DELIVERY'" class="summary-address">
              {{ deliveryAddress.trim() || 'Alamat belum diisi' }}
            </div>
            <div class="summary-row">
              <span class="row-label">Rencana Pembayaran</span>
              <span class="row-value text-right">{{ paymentPlanLabel }}</span>
            </div>
            <hr class="summary-divider" />
            <div class="summary-row total-row">
              <span class="total-label">Total Pembayaran</span>
              <span class="total-value">{{ formatRupiah(selectedCartTotal) }}</span>
            </div>
          </div>

          <!-- PRD Business Rules Note -->
          <div class="rule-box">
            <p class="rule-title"><AppIcon name="info" /> Aturan Pemesanan:</p>
            <ul class="rule-list">
              <li>Pesanan yang diajukan berstatus <strong>MENUNGGU KONFIRMASI</strong>.</li>
              <li>Stok fisik tabung baru dialokasikan setelah disetujui Admin/Petugas pangkalan.</li>
              <li>Pengajuan pesanan ini tidak langsung mengurangi saldo stok pangkalan.</li>
            </ul>
          </div>

          <BaseButton
            variant="primary"
            size="lg"
            class="submit-order-btn"
            :disabled="hasStockConflict || selectedCartItems.length === 0"
            @click="openOrderConfirmation"
          >
            Lanjut ke Konfirmasi Pesanan
          </BaseButton>

          <NuxtLink to="/retailer/catalog" class="back-link">
            <AppIcon name="arrow-left" /> Tambah Tabung Lain
          </NuxtLink>
        </div>
      </div>
    </div>

    <div v-if="cart.length > 0" class="mobile-checkout-bar">
      <label class="mobile-select-all">
        <input type="checkbox" :checked="allItemsSelected" aria-label="Pilih semua produk" @change="toggleSelectAll">
        <span>Semua</span>
      </label>
      <div class="mobile-total">
        <strong>{{ formatRupiah(selectedCartTotal) }}</strong>
        <small>{{ selectedCartCount }} unit dipilih</small>
      </div>
      <button
        type="button"
        class="mobile-checkout-btn"
        :disabled="selectedCartItems.length === 0 || hasStockConflict || isSubmittingOrder"
        @click="openOrderConfirmation"
      >
        Checkout ({{ selectedCartItems.length }})
      </button>
    </div>

    <!-- Modal Konfirmasi Pengajuan Pesanan -->
    <BaseModal
      :is-open="isConfirmSubmitOpen"
      title="Konfirmasi Pengajuan Pesanan"
      size="md"
      @close="isConfirmSubmitOpen = false"
    >
      <template #body>
        <div class="confirm-content">
          <p class="confirm-intro">
            Apakah Anda yakin ingin mengajukan pesanan ini ke pangkalan LPG?
          </p>

          <div class="confirm-items-box">
            <div
              v-for="item in selectedCartItems"
              :key="item.product_id"
              class="confirm-item-line"
            >
              <span>{{ item.quantity }}x {{ item.product_name }}</span>
              <span class="fw-bold">{{ formatRupiah(item.price * item.quantity) }}</span>
            </div>
            <hr />
            <div class="confirm-total-line">
              <span>Total Pesanan</span>
              <span class="text-primary fw-800">{{ formatRupiah(selectedCartTotal) }}</span>
            </div>
          </div>

          <div class="confirm-info-box">
            <div class="confirm-info-line">
              <span>Metode Pengambilan</span>
              <strong>{{ deliveryMethodLabel }}</strong>
            </div>
            <div v-if="deliveryMethod === 'DELIVERY'" class="confirm-info-line">
              <span>Alamat Pengantaran</span>
              <strong class="confirm-address">{{ deliveryAddress.trim() }}</strong>
            </div>
            <div v-if="deliveryNote.trim()" class="confirm-info-line">
              <span>Catatan</span>
              <strong class="confirm-address">{{ deliveryNote.trim() }}</strong>
            </div>
            <div class="confirm-info-line">
              <span>Rencana Pembayaran</span>
              <strong>{{ paymentPlanLabel }}</strong>
            </div>
          </div>

          <p class="confirm-note">
            Setelah diajukan, status pesanan menjadi <strong>MENUNGGU KONFIRMASI</strong>.
            Admin atau petugas pangkalan akan memverifikasi ketersediaan stok fisik sebelum menyetujui.
          </p>
        </div>
      </template>

      <template #footer>
        <BaseButton
          variant="secondary"
          :disabled="isSubmittingOrder"
          @click="isConfirmSubmitOpen = false"
        >
          Periksa Kembali
        </BaseButton>
        <BaseButton
          variant="primary"
          :loading="isSubmittingOrder"
          @click="handleSubmitOrder"
        >
          <AppIcon name="check-circle" /> Ya, Ajukan Pesanan
        </BaseButton>
      </template>
    </BaseModal>

    <!-- Modal Konfirmasi Kosongkan Keranjang -->
    <BaseModal
      :is-open="isConfirmClearOpen"
      title="Kosongkan Keranjang"
      size="sm"
      @close="isConfirmClearOpen = false"
    >
      <template #body>
        <p class="text-sm text-muted">
          Apakah Anda yakin ingin menghapus seluruh produk dari keranjang belanja?
        </p>
      </template>
      <template #footer>
        <BaseButton variant="secondary" @click="isConfirmClearOpen = false">Batal</BaseButton>
        <BaseButton variant="danger" @click="handleClearCartConfirm">Ya, Kosongkan</BaseButton>
      </template>
    </BaseModal>
  </div>
</template>

<style scoped>
.retailer-cart-page {
  display: flex;
  flex-direction: column;
  gap: var(--space-5);
}

.cart-header {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
}

@media (min-width: 640px) {
  .cart-header {
    flex-direction: row;
    align-items: center;
    justify-content: space-between;
  }
}

.cart-header-left {
  display: flex;
  align-items: center;
  gap: var(--space-3);
}

.back-icon-btn {
  width: 38px;
  height: 38px;
  border-radius: var(--radius-md);
  background-color: var(--color-surface);
  border: 1px solid var(--color-border);
  color: var(--color-text);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  transition: all var(--transition-fast);
}

.back-icon-btn:hover {
  background-color: var(--color-primary-50);
  border-color: var(--color-primary-600);
  color: var(--color-primary-700);
}

.page-title {
  font-size: var(--font-size-xl);
  font-weight: 800;
  color: var(--color-text);
  margin: 0;
}

.page-desc {
  font-size: var(--font-size-sm);
  color: var(--color-text-muted);
  margin: 0;
}

.empty-cart-card {
  background-color: var(--color-surface);
  border: 1px dashed var(--color-border);
  border-radius: var(--radius-xl);
  padding: var(--space-8) var(--space-4);
}

/* Cart Layout */
.cart-layout {
  display: flex;
  flex-direction: column;
  gap: var(--space-5);
}

@media (min-width: 900px) {
  .cart-layout {
    flex-direction: row;
    align-items: flex-start;
  }
}

.cart-items-section {
  flex: 1 1 0;
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
}

.conflict-alert {
  display: flex;
  align-items: flex-start;
  gap: var(--space-3);
  padding: var(--space-3) var(--space-4);
  background-color: var(--color-danger-bg);
  border: 1px solid var(--color-danger-border);
  border-radius: var(--radius-md);
  font-size: var(--font-size-sm);
  color: var(--color-danger);
}

.items-card {
  background-color: var(--color-surface);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-xl);
  padding: var(--space-5);
  box-shadow: var(--shadow-xs);
}

.card-header-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding-bottom: var(--space-3);
  border-bottom: 1px solid var(--color-border);
  margin-bottom: var(--space-4);
}

.section-title {
  font-size: var(--font-size-md);
  font-weight: 700;
  color: var(--color-text);
  margin: 0;
}

.clear-btn {
  background: none;
  border: none;
  color: var(--color-danger);
  font-size: var(--font-size-xs);
  font-weight: 600;
  cursor: pointer;
  padding: 4px 8px;
  border-radius: var(--radius-sm);
}

.clear-btn:hover {
  background-color: var(--color-danger-bg);
}

/* Item Rows */
.cart-items-list {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
}

.cart-item-row {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
  padding: var(--space-4);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
  background-color: var(--color-surface);
  transition: all var(--transition-fast);
}

@media (min-width: 640px) {
  .cart-item-row {
    flex-direction: row;
    align-items: center;
    justify-content: space-between;
  }
}

.cart-item-row.has-error {
  border-color: var(--color-danger-border);
  background-color: var(--color-danger-bg);
}

.item-main-group {
  display: flex;
  align-items: flex-start;
  gap: var(--space-3);
  flex: 1 1 auto;
  min-width: 0;
}

.item-thumb-wrap {
  width: 68px;
  height: 68px;
  border-radius: var(--radius-md);
  border: 1px solid var(--color-border);
  background-color: var(--color-surface-subtle);
  overflow: hidden;
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: center;
}

.item-thumb-img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.item-thumb-fallback {
  font-size: var(--font-size-xs);
  font-weight: 800;
  color: var(--color-primary-700);
}

.item-info {
  flex: 1 1 auto;
  min-width: 0;
}

.item-badge-title {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  margin-bottom: 4px;
}

.size-pill {
  background-color: var(--color-primary-100);
  color: var(--color-primary-900);
  font-size: var(--font-size-xs);
  font-weight: 700;
  padding: 2px 8px;
  border-radius: var(--radius-sm);
}

.item-name {
  font-size: var(--font-size-md);
  font-weight: 700;
  color: var(--color-text);
  margin: 0;
}

.item-price-unit {
  font-size: var(--font-size-sm);
  color: #059669;
  font-weight: 700;
  margin-bottom: 2px;
}

.item-stock-notice {
  font-size: var(--font-size-xs);
  color: var(--color-text-muted);
}

.item-error-msg {
  font-size: var(--font-size-xs);
  color: var(--color-danger);
  font-weight: 600;
  margin-top: 4px;
}

.item-actions {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-4);
}

@media (min-width: 640px) {
  .item-actions {
    justify-content: flex-end;
  }
}

/* Qty Counter */
.qty-counter {
  display: flex;
  align-items: center;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  overflow: hidden;
  background-color: var(--color-surface);
}

.qty-btn {
  width: 34px;
  height: 34px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 16px;
  font-weight: 700;
  color: var(--color-text);
  background-color: var(--color-surface-subtle);
  border: none;
  cursor: pointer;
}

.qty-btn:hover:not(:disabled) {
  background-color: #ECFDF5;
  color: #059669;
}

.qty-btn:disabled {
  opacity: 0.35;
  cursor: not-allowed;
}

.qty-num {
  width: 36px;
  text-align: center;
  font-size: var(--font-size-sm);
  font-weight: 700;
}

.subtotal-cell {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  min-width: 100px;
}

.subtotal-label {
  font-size: 10px;
  color: var(--color-text-subtle);
  text-transform: uppercase;
}

.subtotal-value {
  font-size: var(--font-size-sm);
  font-weight: 800;
  color: #09090B;
}

.delete-btn {
  background: none;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  width: 34px;
  height: 34px;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  font-size: 14px;
}

.delete-btn:hover {
  background-color: var(--color-danger-bg);
  border-color: var(--color-danger);
}

/* Summary Section */
.cart-summary-section {
  width: 100%;
}

@media (min-width: 900px) {
  .cart-summary-section {
    width: 340px;
    flex-shrink: 0;
  }
}

.summary-card {
  background-color: var(--color-surface);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
  padding: var(--space-5);
  box-shadow: var(--shadow-xs);
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
}

.summary-title {
  font-size: var(--font-size-md);
  font-weight: 700;
  color: var(--color-text);
  margin: 0;
  padding-bottom: var(--space-2);
  border-bottom: 1px solid var(--color-border);
}

.summary-rows {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
}

.summary-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: var(--font-size-sm);
}

.row-label {
  color: var(--color-text-muted);
}

.row-value {
  font-weight: 600;
  color: var(--color-text);
}

.summary-divider {
  border: none;
  border-top: 1px solid var(--color-border);
  margin: var(--space-2) 0;
}

.total-row {
  padding-top: var(--space-1);
}

.total-label {
  font-size: var(--font-size-md);
  font-weight: 700;
  color: var(--color-text);
}

.total-value {
  font-size: 24px;
  font-weight: 800;
  color: #059669;
}

.rule-box {
  background-color: #ECFDF5;
  border: 1px solid #A7F3D0;
  border-radius: var(--radius-md);
  padding: var(--space-3);
  font-size: var(--font-size-xs);
  color: #065F46;
}

.rule-title {
  font-weight: 700;
  margin: 0 0 4px;
  color: #047857;
}

.rule-list {
  padding-left: var(--space-4);
  margin: 0;
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.submit-order-btn {
  width: 100%;
}

.back-link {
  text-align: center;
  font-size: var(--font-size-xs);
  color: var(--color-primary-700);
  font-weight: 600;
  text-decoration: none;
}

.back-link:hover {
  text-decoration: underline;
}

/* Modal Content */
.confirm-content {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
}

.confirm-intro {
  font-size: var(--font-size-sm);
  color: var(--color-text);
  margin: 0;
}

.confirm-items-box {
  background-color: var(--color-surface-subtle);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  padding: var(--space-3);
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
  font-size: var(--font-size-sm);
}

.confirm-item-line,
.confirm-total-line {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.confirm-note {
  font-size: var(--font-size-xs);
  color: var(--color-text-muted);
  line-height: 1.4;
  margin: 0;
}

.text-right {
  text-align: right;
}
.fw-bold {
  font-weight: 700;
}
.fw-800 {
  font-weight: 800;
}
.text-primary {
  color: var(--color-primary-700);
}

/* Checkout panels: pengambilan & rencana pembayaran */
.checkout-panel {
  background-color: var(--color-surface);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-xl);
  padding: var(--space-5);
  box-shadow: var(--shadow-xs);
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
}

.panel-heading {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.panel-heading .section-title {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
}

.panel-desc {
  margin: 0;
  font-size: var(--font-size-xs);
  color: var(--color-text-muted);
  line-height: 1.45;
}

.choice-grid {
  display: grid;
  grid-template-columns: 1fr;
  gap: var(--space-3);
}

@media (min-width: 640px) {
  .choice-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .payment-choice-grid {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
}

.choice-card {
  position: relative;
  display: flex;
  align-items: flex-start;
  gap: var(--space-3);
  padding: var(--space-4);
  border: 1.5px solid var(--color-border);
  border-radius: var(--radius-lg);
  background-color: var(--color-surface);
  cursor: pointer;
  transition: border-color var(--transition-fast), box-shadow var(--transition-fast), background-color var(--transition-fast);
}

.choice-card:hover {
  border-color: var(--color-primary-300, #6EE7B7);
}

.choice-card.selected {
  border-color: var(--color-primary-600);
  background-color: var(--color-primary-50);
  box-shadow: 0 0 0 3px var(--color-primary-100);
}

.choice-card-compact {
  flex-direction: column;
  gap: var(--space-1);
}

.choice-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 38px;
  height: 38px;
  border-radius: var(--radius-md);
  background-color: var(--color-primary-100);
  color: var(--color-primary-800);
  flex-shrink: 0;
}

.choice-body {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}

.choice-body strong {
  font-size: var(--font-size-sm);
  color: var(--color-text);
}

.choice-body small {
  font-size: var(--font-size-xs);
  color: var(--color-text-muted);
  line-height: 1.4;
}

.choice-detail {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
  padding: var(--space-4);
  border: 1px dashed var(--color-border);
  border-radius: var(--radius-lg);
  background-color: var(--color-surface-subtle);
}

.choice-detail :deep(.form-group) {
  margin-bottom: 0;
}

.pickup-note,
.plan-note {
  display: flex;
  align-items: flex-start;
  gap: var(--space-2);
  padding: var(--space-3);
  border-radius: var(--radius-md);
  background-color: var(--color-primary-50);
  border: 1px solid var(--color-primary-200);
  color: var(--color-primary-800);
  font-size: var(--font-size-xs);
  line-height: 1.5;
}

.pickup-note :deep(svg),
.plan-note :deep(svg) {
  flex-shrink: 0;
  margin-top: 1px;
}

.summary-address {
  font-size: var(--font-size-xs);
  color: var(--color-text-muted);
  background-color: var(--color-surface-subtle);
  border-radius: var(--radius-sm);
  padding: 6px 8px;
  line-height: 1.4;
}

.confirm-info-box {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
  padding: var(--space-3);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  background-color: var(--color-surface);
  font-size: var(--font-size-sm);
}

.confirm-info-line {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: var(--space-3);
}

.confirm-info-line > span {
  color: var(--color-text-muted);
  flex-shrink: 0;
}

.confirm-info-line > strong {
  text-align: right;
  color: var(--color-text);
}

.confirm-address {
  max-width: 65%;
  font-weight: 600;
  line-height: 1.4;
}

.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  margin: -1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
  border: 0;
}

.select-all-control {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  min-width: 0;
  cursor: pointer;
}

.select-all-control input,
.item-select-control input,
.mobile-select-all input {
  width: 18px;
  height: 18px;
  margin: 0;
  accent-color: #059669;
  flex: 0 0 auto;
}

.select-all-copy {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.store-heading-mobile {
  display: none;
}

.store-heading-desktop {
  font-size: var(--font-size-md);
  font-weight: 700;
  color: var(--color-text);
}

.selected-count {
  font-size: var(--font-size-xs);
  color: var(--color-text-muted);
  font-weight: 400;
}

.item-select-control {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  align-self: center;
  cursor: pointer;
  flex: 0 0 18px;
}

.cart-count-badge {
  font-size: var(--font-size-xs);
  font-weight: 700;
  color: var(--color-primary-800);
}

.mobile-checkout-bar {
  display: none;
}

@media (max-width: 767px) {
  .retailer-cart-page {
    min-height: calc(100vh - 60px);
    gap: 0;
    background: #f5f5f5;
  }

  .cart-header {
    min-height: 60px;
    padding: 10px 14px;
    flex-direction: row;
    align-items: center;
    gap: 0;
    background: #fff;
    border-bottom: 1px solid var(--color-border);
  }

  .cart-header-left {
    width: 100%;
    gap: 10px;
  }

  .back-icon-btn {
    width: 36px;
    height: 36px;
    background: var(--color-surface-subtle);
    border: 0;
    text-decoration: none;
  }

  .page-title {
    display: flex;
    align-items: center;
    gap: 7px;
    font-size: 18px;
  }

  .cart-count-badge {
    font-size: 12px;
    color: var(--color-text-muted);
    font-weight: 600;
  }

  .page-desc,
  .cart-header > a {
    display: none;
  }

  .cart-layout {
    gap: 12px;
    padding: 12px 12px 0;
  }

  .cart-items-section {
    gap: 12px;
  }

  .items-card {
    padding: 0;
    border: 0;
    border-radius: 0;
    background: transparent;
    box-shadow: none;
  }

  .card-header-row {
    min-height: 60px;
    padding: 10px 12px;
    margin-bottom: 10px;
    border: 1px solid var(--color-border);
    border-radius: 12px;
    background: #fff;
  }

  .store-heading-mobile {
    display: block;
    font-size: 14px;
    font-weight: 700;
    color: var(--color-text);
  }

  .store-heading-desktop {
    display: none;
  }

  .clear-btn {
    white-space: nowrap;
    padding: 6px 4px 6px 8px;
  }

  .cart-items-list {
    gap: 10px;
  }

  .cart-item-row,
  .cart-item-row.has-error {
    position: relative;
    padding: 12px;
    gap: 12px;
    border: 1px solid var(--color-border);
    border-radius: 14px;
    background: #fff;
  }

  .cart-item-row.has-error {
    border-color: var(--color-danger-border);
    background: var(--color-danger-bg);
  }

  .item-select-control {
    position: absolute;
    top: 16px;
    left: 12px;
    z-index: 1;
    align-self: auto;
  }

  .item-main-group {
    gap: 10px;
    padding-left: 28px;
  }

  .item-thumb-wrap {
    width: 76px;
    height: 76px;
  }

  .item-badge-title {
    align-items: flex-start;
    flex-wrap: wrap;
    gap: 5px;
  }

  .item-name {
    width: 100%;
    font-size: 14px;
    line-height: 1.35;
  }

  .item-price-unit {
    margin: 3px 0;
  }

  .item-actions {
    width: 100%;
    justify-content: space-between;
    gap: 8px;
  }

  .qty-btn {
    width: 32px;
    height: 32px;
  }

  .qty-num {
    width: 30px;
  }

  .subtotal-cell {
    min-width: 0;
    margin-left: auto;
  }

  .cart-summary-section {
    display: none;
  }

  .mobile-checkout-bar {
    position: fixed;
    right: 0;
    bottom: 0;
    left: 0;
    z-index: 55;
    display: grid;
    grid-template-columns: auto minmax(0, 1fr) auto;
    align-items: center;
    gap: 10px;
    padding: 10px 12px calc(10px + env(safe-area-inset-bottom));
    border-top: 1px solid var(--color-border);
    background: rgba(255, 255, 255, 0.98);
    box-shadow: 0 -4px 16px rgba(0, 0, 0, 0.08);
  }

  .mobile-select-all {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    color: var(--color-text);
    font-size: 12px;
    font-weight: 600;
    white-space: nowrap;
  }

  .mobile-select-all input {
    width: 17px;
    height: 17px;
  }

  .mobile-total {
    display: flex;
    flex-direction: column;
    min-width: 0;
    align-items: flex-end;
  }

  .mobile-total strong {
    overflow: hidden;
    max-width: 100%;
    color: #059669;
    font-size: 14px;
    font-weight: 800;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .mobile-total small {
    color: var(--color-text-muted);
    font-size: 10px;
    white-space: nowrap;
  }

  .mobile-checkout-btn {
    min-height: 42px;
    padding: 0 14px;
    border: 0;
    border-radius: 10px;
    background: #059669;
    color: #fff;
    font-size: 13px;
    font-weight: 700;
    white-space: nowrap;
    cursor: pointer;
  }

  .mobile-checkout-btn:disabled {
    background: #9ca3af;
    cursor: not-allowed;
  }
}
</style>

