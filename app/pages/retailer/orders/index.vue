<script setup lang="ts">
import { formatRupiah, formatDateTime } from '~/composables/useFormatters'
import type { Order } from '~/types/orders'

definePageMeta({
  layout: 'retailer'
})

const route = useRoute()
const { orders, refreshOrders, addToCart, getProductAvailableQty } = useOrders()
const { products, ensureLoaded } = useProducts()
const { currentUser } = useAuth()
const { showSuccess, showWarning } = useNotification()
const isLoading = ref(true)
const loadError = ref('')
const orderStatuses: Order['status'][] = [
  'MENUNGGU_KONFIRMASI',
  'DIKONFIRMASI',
  'SELESAI',
  'DITOLAK',
  'DIBATALKAN'
]

function getStatusFilter(value: unknown): string {
  return typeof value === 'string' && orderStatuses.some(status => status === value) ? value : 'ALL'
}

async function loadOrdersPage() {
  isLoading.value = true
  loadError.value = ''
  const results = await Promise.allSettled([ensureLoaded(), refreshOrders(true)])
  const failed = results.find(result => result.status === 'rejected')
  if (failed && failed.status === 'rejected') {
    loadError.value = failed.reason instanceof Error ? failed.reason.message : 'Gagal memuat riwayat pesanan.'
  }
  isLoading.value = false
}

onMounted(loadOrdersPage)

// ─── Filter & Search States ───────────────────────────────────────
const searchQuery = ref('')
const statusFilter = ref<string>(getStatusFilter(route.query.status))
const currentPage = ref(1)
const pageSize = 6

watch(() => route.query.status, (value) => {
  statusFilter.value = getStatusFilter(value)
})

// Pengecer HANYA boleh melihat pesanan miliknya sendiri (PRD Rule)
const myOrders = computed(() => {
  const currentRetailerId = currentUser.value?.id
  if (!currentRetailerId) return []
  return orders.value.filter(o => o.retailer_id === currentRetailerId)
})

const filteredOrders = computed(() => {
  return myOrders.value.filter(order => {
    // Filter status
    if (statusFilter.value !== 'ALL' && order.status !== statusFilter.value) {
      return false
    }
    // Search nomor order
    if (searchQuery.value.trim()) {
      const q = searchQuery.value.trim().toLowerCase()
      const matchNum = order.number.toLowerCase().includes(q)
      const matchItem = order.items.some(it => it.product_name.toLowerCase().includes(q))
      return matchNum || matchItem
    }
    return true
  })
})

const totalPages = computed(() => Math.ceil(filteredOrders.value.length / pageSize) || 1)

const paginatedOrders = computed(() => {
  const start = (currentPage.value - 1) * pageSize
  return filteredOrders.value.slice(start, start + pageSize)
})

watch([searchQuery, statusFilter], () => {
  currentPage.value = 1
})

function formatProductSummary(items: Order['items']): string {
  if (items.length === 0) return '0 item'
  const first = items[0]
  if (!first) return '0 item'
  if (items.length === 1) {
    return `${first.quantity}x ${first.product_name}`
  }
  return `${first.quantity}x ${first.product_name} (+${items.length - 1} produk lain)`
}

function deliveryLabel(order: Order): string {
  return order.delivery_method === 'DELIVERY' ? 'Diantar Pangkalan' : 'Ambil di Pangkalan'
}

function paymentPlanLabel(order: Order): string {
  return {
    TUNAI: 'Tunai',
    TRANSFER: 'Transfer Manual',
    BON: 'Bon'
  }[order.preferred_payment_method] || 'Tunai'
}

async function handleReorder(order: Order) {
  await ensureLoaded().catch(() => {})
  let added = 0
  let skipped = 0
  for (const item of order.items) {
    const prod = products.value.find(p => p.id === item.product_id && p.active)
    if (!prod) {
      skipped += 1
      continue
    }
    const available = getProductAvailableQty(prod.id)
    if (available <= 0) {
      skipped += 1
      continue
    }
    try {
      const qtyToAdd = Math.min(item.quantity, available)
      await addToCart(prod, qtyToAdd)
      added += 1
    } catch {
      skipped += 1
    }
  }
  if (added > 0) {
    showSuccess(
      skipped > 0
        ? `${added} produk ditambahkan ke keranjang (${skipped} produk dilewati karena stok terbatas/nonaktif).`
        : 'Item pesanan berhasil dimasukkan kembali ke keranjang.'
    )
    await navigateTo('/retailer/cart')
  } else {
    showWarning('Produk pada pesanan ini sedang habis atau sudah tidak aktif di katalog.')
  }
}
</script>

<template>
  <div class="retailer-orders-page">
    <!-- Header -->
    <div class="page-header">
      <div class="page-header-left">
        <NuxtLink to="/retailer/catalog" class="back-icon-btn" aria-label="Kembali ke Katalog" title="Kembali ke Katalog">
          <AppIcon name="arrow-left" size="18" />
        </NuxtLink>
        <div>
          <h1 class="page-title"><AppIcon name="package" /> Riwayat Pesanan Saya</h1>
          <p class="page-desc">
            Pantau status pengajuan pesanan tabung gas LPG Anda ke pangkalan secara real-time.
          </p>
        </div>
      </div>

      <NuxtLink to="/retailer/catalog">
        <BaseButton variant="primary" size="sm">+ Buat Pesanan Baru</BaseButton>
      </NuxtLink>
    </div>

    <!-- Filter Bar & Search -->
    <div class="filter-bar">
      <div class="search-box">
        <span class="search-icon"><AppIcon name="search" /></span>
        <input
          v-model="searchQuery"
          type="search"
          placeholder="Cari nomor pesanan (ORD-...) atau nama produk..."
          class="search-input"
        />
        <button
          v-if="searchQuery"
          type="button"
          class="clear-search-btn"
          @click="searchQuery = ''"
        >
          <AppIcon name="x" />
        </button>
      </div>

      <div class="status-chips">
        <button
          v-for="opt in [
            { key: 'ALL', label: 'Semua' },
            { key: 'MENUNGGU_KONFIRMASI', label: 'Menunggu' },
            { key: 'DIKONFIRMASI', label: 'Dikonfirmasi' },
            { key: 'SELESAI', label: 'Selesai' },
            { key: 'DITOLAK', label: 'Ditolak' },
            { key: 'DIBATALKAN', label: 'Dibatalkan' }
          ]"
          :key="opt.key"
          :class="['status-chip', { active: statusFilter === opt.key }]"
          type="button"
          @click="statusFilter = opt.key"
        >
          {{ opt.label }}
        </button>
      </div>
    </div>

    <LoadingSkeleton v-if="isLoading" :count="3" />

    <ErrorState
      v-else-if="loadError"
      title="Gagal Memuat Pesanan"
      :description="loadError"
      @retry="loadOrdersPage"
    />

    <!-- Empty State -->
    <div v-else-if="filteredOrders.length === 0" class="empty-state-card">
      <EmptyState
        title="Tidak Ada Pesanan Ditemukan"
        :description="
          myOrders.length === 0
            ? 'Anda belum pernah membuat pesanan tabung gas. Silakan mulai belanja dari katalog produk.'
            : 'Tidak ada pesanan yang sesuai dengan filter atau kata kunci pencarian Anda.'
        "
      >
        <template #actions>
          <NuxtLink v-if="myOrders.length === 0" to="/retailer/catalog">
            <BaseButton variant="primary">Mulai Pesan Tabung Gas</BaseButton>
          </NuxtLink>
          <BaseButton
            v-else
            variant="secondary"
            size="sm"
            @click="searchQuery = ''; statusFilter = 'ALL'"
          >
            Reset Filter
          </BaseButton>
        </template>
      </EmptyState>
    </div>

    <!-- Orders List (Mobile-First Cards) -->
    <div v-else class="orders-list">
      <div
        v-for="order in paginatedOrders"
        :key="order.id"
        class="order-card"
      >
        <div class="order-card-header">
          <div class="order-number-date">
            <span class="order-number">{{ order.number }}</span>
            <span class="order-date">{{ formatDateTime(order.created_at) }}</span>
          </div>

          <StatusBadge :status="order.status" size="sm" />
        </div>

        <div class="order-card-body">
          <div class="order-items-preview">
            <span class="items-icon"><AppIcon name="tag" /></span>
            <div class="items-text">
              <span class="items-title">{{ formatProductSummary(order.items) }}</span>
              <span class="items-total-qty">
                Total: {{ order.items.reduce((s, it) => s + it.quantity, 0) }} tabung
              </span>
            </div>
          </div>

          <div class="order-meta-badges">
            <span :class="['meta-badge', order.delivery_method === 'DELIVERY' ? 'badge-delivery' : 'badge-pickup']">
              <AppIcon :name="order.delivery_method === 'DELIVERY' ? 'truck' : 'store'" size="13" />
              {{ deliveryLabel(order) }}
            </span>
            <span class="meta-badge badge-payment">
              <AppIcon name="wallet" size="13" />
              Rencana: {{ paymentPlanLabel(order) }}
            </span>
            <span v-if="order.status === 'SELESAI' && order.sale?.payment_status" class="meta-badge badge-settlement">
              <AppIcon name="receipt" size="13" />
              {{ order.sale.payment_status === 'LUNAS' ? 'Lunas' : order.sale.payment_status === 'DIBAYAR_SEBAGIAN' ? 'Dibayar Sebagian' : 'Belum Dibayar' }}
            </span>
          </div>

          <div v-if="order.delivery_method === 'DELIVERY' && order.delivery_address" class="order-address-note">
            <AppIcon name="map-pin" size="14" />
            <span>{{ order.delivery_address }}</span>
          </div>

          <div v-if="order.status === 'DITOLAK' && order.rejection_reason" class="rejection-note">
            <strong>Alasan penolakan:</strong> {{ order.rejection_reason }}
          </div>
        </div>

        <div class="order-card-footer">
          <div class="total-price-block">
            <span class="total-label">Total Pesanan</span>
            <span class="total-amount">{{ formatRupiah(order.total) }}</span>
          </div>

          <div class="footer-actions">
            <BaseButton
              v-if="order.items.length > 0"
              variant="ghost"
              size="sm"
              @click="handleReorder(order)"
            >
              Pesan Lagi
            </BaseButton>
            <NuxtLink :to="`/retailer/orders/${order.id}`">
              <BaseButton variant="secondary" size="sm">
                Lihat Rincian <AppIcon name="arrow-right" size="14" />
              </BaseButton>
            </NuxtLink>
          </div>
        </div>
      </div>
    </div>

    <!-- Pagination -->
    <PaginationNav
      v-if="totalPages > 1"
      :current-page="currentPage"
      :total-pages="totalPages"
      :total-items="filteredOrders.length"
      :page-size="pageSize"
      @update:page="(p: number) => currentPage = p"
    />
  </div>
</template>

<style scoped>
.retailer-orders-page {
  display: flex;
  flex-direction: column;
  gap: var(--space-5);
}

.page-header {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
  margin-bottom: 0;
}

@media (min-width: 640px) {
  .page-header {
    flex-direction: row;
    align-items: center;
    justify-content: space-between;
  }
}

.page-header-left {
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

.footer-actions {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  flex-wrap: wrap;
}

.page-title {
  font-size: var(--font-size-2xl);
  font-weight: 800;
  color: #09090B;
  letter-spacing: -0.02em;
  margin: 0;
}

.page-desc {
  font-size: var(--font-size-sm);
  color: var(--color-text-muted);
  margin: 0;
}

/* Filter Bar */
.filter-bar {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
}

@media (min-width: 768px) {
  .filter-bar {
    flex-direction: row;
    align-items: center;
    justify-content: space-between;
  }

  .search-box {
    flex: 1 1 260px;
  }
}

.search-box {
  position: relative;
  display: flex;
  align-items: center;
  flex: 1 1 260px;
  max-width: 420px;
}

.search-icon {
  position: absolute;
  left: 14px;
  font-size: 14px;
  color: var(--color-text-subtle);
  pointer-events: none;
}

.search-input {
  width: 100%;
  padding: 10px 38px 10px 38px;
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

.status-chips {
  display: flex;
  gap: var(--space-2);
  overflow-x: auto;
  padding-bottom: 2px;
}

.status-chip {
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

.status-chip:hover {
  border-color: #059669;
  color: #059669;
}

.status-chip.active {
  background-color: #059669;
  border-color: #059669;
  color: #ffffff;
  box-shadow: 0 1px 3px rgba(5, 150, 105, 0.25);
}

/* Empty State Card */
.empty-state-card {
  background-color: var(--color-surface);
  border: 1px dashed var(--color-border);
  border-radius: var(--radius-xl);
  padding: var(--space-8) var(--space-4);
}

/* Order Cards List */
.orders-list {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
}

.order-card {
  background-color: var(--color-surface);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
  padding: var(--space-4) var(--space-5);
  box-shadow: var(--shadow-xs);
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
  transition: all var(--transition-fast);
}

.order-card:hover {
  border-color: var(--color-primary-200);
  box-shadow: var(--shadow-sm);
}

.order-card-header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: var(--space-2);
  padding-bottom: var(--space-3);
  border-bottom: 1px solid var(--color-border);
}

.order-number-date {
  display: flex;
  flex-direction: column;
}

.order-number {
  font-size: var(--font-size-sm);
  font-weight: 700;
  font-family: var(--font-mono);
  color: #059669;
}

.order-date {
  font-size: var(--font-size-xs);
  color: var(--color-text-muted);
}

.order-card-body {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
}

.order-items-preview {
  display: flex;
  align-items: center;
  gap: var(--space-3);
}

.items-icon {
  font-size: 18px;
}

.items-text {
  display: flex;
  flex-direction: column;
}

.items-title {
  font-size: var(--font-size-sm);
  font-weight: 600;
  color: var(--color-text);
}

.items-total-qty {
  font-size: var(--font-size-xs);
  color: var(--color-text-muted);
}

.rejection-note {
  font-size: var(--font-size-xs);
  color: var(--color-danger);
  background-color: var(--color-danger-bg);
  padding: 6px 12px;
  border-radius: var(--radius-md);
  margin-top: 2px;
}

.order-meta-badges {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.meta-badge {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 4px 9px;
  border-radius: var(--radius-full);
  font-size: 11px;
  font-weight: 700;
  border: 1px solid transparent;
}

.badge-delivery {
  background-color: #EFF6FF;
  border-color: #BFDBFE;
  color: #1D4ED8;
}

.badge-pickup {
  background-color: var(--color-primary-50);
  border-color: var(--color-primary-200);
  color: var(--color-primary-800);
}

.badge-payment {
  background-color: #FFFBEB;
  border-color: #FDE68A;
  color: #92400E;
}

.badge-settlement {
  background-color: var(--color-surface-subtle);
  border-color: var(--color-border);
  color: var(--color-text-muted);
}

.order-address-note {
  display: flex;
  align-items: flex-start;
  gap: 6px;
  font-size: var(--font-size-xs);
  color: var(--color-text-muted);
  line-height: 1.4;
}

.order-address-note :deep(svg) {
  flex-shrink: 0;
  margin-top: 1px;
}

.order-card-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding-top: var(--space-3);
  border-top: 1px dashed var(--color-border);
}

.total-price-block {
  display: flex;
  flex-direction: column;
}

.total-label {
  font-size: 11px;
  color: var(--color-text-subtle);
  text-transform: uppercase;
  letter-spacing: 0.03em;
}

.total-amount {
  font-size: var(--font-size-md);
  font-weight: 800;
  color: #09090B;
}

@media (max-width: 639px) {
  .retailer-orders-page { gap: var(--space-4); }
  .page-header-left { align-items: flex-start; }
  .page-title { font-size: var(--font-size-xl); line-height: 1.2; }
  .page-desc { line-height: 1.45; }
  .page-header > a, .page-header > a :deep(button) { width: 100%; }
  .search-box { max-width: none; flex: none; width: 100%; }
  .status-chips { margin-inline: -2px; padding-inline: 2px; }
  .order-card { padding: var(--space-3); }
  .order-card-header { align-items: flex-start; }
  .order-number { font-size: var(--font-size-xs); overflow-wrap: anywhere; }
  .order-card-footer { align-items: stretch; flex-direction: column; gap: var(--space-3); }
  .total-price-block { gap: 2px; }
  .footer-actions { width: 100%; display: grid; grid-template-columns: 1fr 1fr; }
  .footer-actions > *, .footer-actions :deep(button) { width: 100%; }
}
</style>
