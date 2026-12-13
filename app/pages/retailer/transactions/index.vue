<script setup lang="ts">
import { formatRupiah, formatDateTime } from '~/composables/useFormatters'
import type { Sale } from '~/types/sales'

definePageMeta({
  layout: 'retailer'
})

const { fetchMyTransactions, fetchSaleDetail } = useSalesPayments()

const filters = reactive({
  q: '',
  payment_status: '',
  from: '',
  to: ''
})

const page = ref(1)
const limit = 10
const rows = ref<Sale[]>([])
const pagination = ref({ page: 1, limit, total: 0 })
const loading = ref(true)
const errorMessage = ref('')

const detailOpen = ref(false)
const detailLoading = ref(false)
const detailError = ref('')
const selectedSale = ref<Sale | null>(null)
const lastSale = ref<Sale | null>(null)

const totalPages = computed(() => Math.ceil(pagination.value.total / limit) || 1)

const statusOptions = [
  { value: '', label: 'Semua status' },
  { value: 'BELUM_DIBAYAR', label: 'Belum dibayar' },
  { value: 'DIBAYAR_SEBAGIAN', label: 'Dibayar sebagian' },
  { value: 'LUNAS', label: 'Lunas' }
]

async function load(targetPage = 1) {
  page.value = targetPage
  loading.value = true
  errorMessage.value = ''
  try {
    const result = await fetchMyTransactions({
      page: page.value,
      limit,
      q: filters.q.trim() || undefined,
      payment_status: (filters.payment_status || undefined) as Sale['payment_status'],
      from: filters.from || undefined,
      to: filters.to || undefined
    })
    rows.value = result.items
    pagination.value = result.pagination
  } catch (error: unknown) {
    rows.value = []
    errorMessage.value = error instanceof Error ? error.message : 'Gagal memuat transaksi.'
  } finally {
    loading.value = false
  }
}

function resetFilters() {
  filters.q = ''
  filters.payment_status = ''
  filters.from = ''
  filters.to = ''
  load(1)
}

async function openDetail(sale: Sale) {
  lastSale.value = sale
  detailOpen.value = true
  detailLoading.value = true
  detailError.value = ''
  selectedSale.value = null
  try {
    selectedSale.value = await fetchSaleDetail(sale.id)
  } catch (error: unknown) {
    detailError.value = error instanceof Error ? error.message : 'Gagal memuat rincian transaksi.'
  } finally {
    detailLoading.value = false
  }
}

function closeDetail() {
  detailOpen.value = false
  selectedSale.value = null
  detailError.value = ''
}

onMounted(() => load(1))
</script>

<template>
  <div class="transactions-page">
    <div class="page-header">
      <div>
        <span class="page-eyebrow">PG-26 · Riwayat Pembelian</span>
        <h1 class="page-title">Transaksi Saya</h1>
        <p class="page-desc">
          Semua transaksi milik akun Anda, termasuk status pembayaran dan sisa tagihan.
          Halaman ini hanya menampilkan data milik akun yang sedang masuk.
        </p>
      </div>
      <NuxtLink to="/retailer/receivables">
        <BaseButton variant="secondary" size="sm">
          <AppIcon name="wallet" /> Bon Aktif Saya
        </BaseButton>
      </NuxtLink>
    </div>

    <div class="tab-links">
      <NuxtLink to="/retailer/transactions" class="tab-link active">Transaksi</NuxtLink>
      <NuxtLink to="/retailer/receivables" class="tab-link">Tagihan / Bon</NuxtLink>
    </div>

    <div class="filter-card">
      <div class="filter-grid">
        <BaseInput
          v-model="filters.q"
          label="Cari nomor transaksi"
          placeholder="SAL-..."
          @keyup.enter="load(1)"
        />
        <BaseSelect v-model="filters.payment_status" label="Status Pembayaran" :options="statusOptions" />
        <div class="date-grid">
          <BaseInput v-model="filters.from" type="date" label="Dari Tanggal" />
          <BaseInput v-model="filters.to" type="date" label="Sampai Tanggal" />
        </div>
      </div>
      <div class="filter-actions">
        <BaseButton variant="secondary" size="sm" @click="resetFilters">Reset</BaseButton>
        <BaseButton variant="primary" size="sm" :loading="loading" @click="load(1)">Terapkan</BaseButton>
      </div>
    </div>

    <LoadingSkeleton v-if="loading" :count="4" />

    <ErrorState
      v-else-if="errorMessage"
      title="Gagal Memuat Transaksi"
      :description="errorMessage"
      @retry="load(page)"
    />

    <template v-else>
      <div class="results-bar">
        <p><strong>{{ pagination.total }}</strong> transaksi ditemukan.</p>
        <BaseButton variant="ghost" size="sm" @click="load(page)">
          <AppIcon name="refresh" /> Muat Ulang
        </BaseButton>
      </div>

      <EmptyState
        v-if="rows.length === 0"
        title="Belum Ada Transaksi"
        description="Transaksi terbentuk setelah serah-terima pesanan selesai atau penjualan langsung dicatat petugas."
        icon="receipt"
      >
        <template #actions>
          <NuxtLink to="/retailer/orders">
            <BaseButton variant="secondary" size="sm">Lihat Pesanan Saya</BaseButton>
          </NuxtLink>
        </template>
      </EmptyState>

      <template v-else>
        <div class="transaction-list">
          <article v-for="sale in rows" :key="sale.id" class="transaction-card">
            <div class="card-head">
              <div>
                <strong class="sale-number">{{ sale.number }}</strong>
                <span class="sale-date">{{ formatDateTime(sale.created_at) }}</span>
              </div>
              <StatusBadge :status="sale.payment_status" size="sm" />
            </div>

            <div class="card-meta">
              <span :class="['source-pill', sale.source === 'DIRECT' ? 'direct' : 'order']">
                {{ sale.source === 'DIRECT' ? 'Penjualan langsung' : 'Pesanan' }}
              </span>
              <span v-if="sale.order_number" class="order-ref">Order {{ sale.order_number }}</span>
            </div>

            <div class="amount-grid">
              <div class="amount-cell">
                <span>Total</span>
                <strong>{{ formatRupiah(sale.total) }}</strong>
              </div>
              <div class="amount-cell">
                <span>Dibayar</span>
                <strong class="text-success">{{ formatRupiah(sale.paid) }}</strong>
              </div>
              <div class="amount-cell">
                <span>Sisa</span>
                <strong :class="Number(sale.balance) > 0 ? 'text-danger' : 'text-muted'">
                  {{ formatRupiah(sale.balance) }}
                </strong>
              </div>
            </div>

            <div class="card-foot">
              <span class="payment-type">
                {{ sale.payment_type === 'BON' ? 'Bon / bertahap' : 'Tunai' }}
              </span>
              <BaseButton variant="secondary" size="sm" @click="openDetail(sale)">
                Rincian <AppIcon name="arrow-right" size="13" />
              </BaseButton>
            </div>
          </article>
        </div>

        <PaginationNav
          v-if="totalPages > 1"
          :current-page="page"
          :total-pages="totalPages"
          :total-items="pagination.total"
          :page-size="limit"
          @update:page="load"
        />
      </template>
    </template>

    <SaleDetailModal
      :is-open="detailOpen"
      :sale="selectedSale"
      :loading="detailLoading"
      :error="detailError"
      @close="closeDetail"
      @retry="lastSale ? openDetail(lastSale) : closeDetail()"
    />
  </div>
</template>

<style scoped>
.transactions-page {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
}

.page-header {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
}

@media (min-width: 640px) {
  .page-header {
    flex-direction: row;
    align-items: flex-start;
    justify-content: space-between;
  }
}

.page-eyebrow {
  font-size: 10px;
  font-weight: 800;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: var(--color-primary-700);
}

.page-title {
  margin: 2px 0 0;
  font-size: var(--font-size-2xl);
  font-weight: 800;
  letter-spacing: -0.02em;
  color: var(--color-text);
}

.page-desc {
  margin: var(--space-1) 0 0;
  font-size: var(--font-size-sm);
  color: var(--color-text-muted);
  line-height: 1.5;
}

.tab-links {
  display: flex;
  gap: var(--space-2);
  border-bottom: 1px solid var(--color-border);
}

.tab-link {
  padding: 8px 14px;
  font-size: var(--font-size-sm);
  font-weight: 600;
  color: var(--color-text-muted);
  text-decoration: none;
  border-bottom: 2px solid transparent;
  margin-bottom: -1px;
}

.tab-link.active {
  color: var(--color-primary-700);
  border-bottom-color: var(--color-primary-600);
}

.filter-card {
  background-color: var(--color-surface);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
  padding: var(--space-4);
  box-shadow: var(--shadow-xs);
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
}

.filter-grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 0 var(--space-3);
  min-width: 0;
}

@media (min-width: 768px) {
  .filter-grid {
    grid-template-columns: minmax(0, 1.2fr) minmax(0, 1fr) minmax(0, 1.4fr);
  }
}

.filter-grid > * {
  min-width: 0;
}

.filter-grid :deep(.form-group) {
  margin-bottom: var(--space-2);
  min-width: 0;
}

.date-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--space-2);
  min-width: 0;
}

@media (max-width: 359px) {
  .date-grid {
    grid-template-columns: minmax(0, 1fr);
  }
}

.filter-actions {
  display: flex;
  justify-content: flex-end;
  gap: var(--space-2);
}

.results-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-2);
  font-size: var(--font-size-sm);
  color: var(--color-text-muted);
}

.results-bar p {
  margin: 0;
}

.transaction-list {
  display: grid;
  grid-template-columns: 1fr;
  gap: var(--space-3);
}

@media (min-width: 900px) {
  .transaction-list {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

.transaction-card {
  background-color: var(--color-surface);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
  padding: var(--space-4);
  box-shadow: var(--shadow-xs);
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
}

.card-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: var(--space-2);
  padding-bottom: var(--space-2);
  border-bottom: 1px solid var(--color-border);
}

.sale-number {
  display: block;
  font-size: var(--font-size-sm);
  font-weight: 800;
  color: var(--color-primary-800);
}

.sale-date {
  font-size: 11px;
  color: var(--color-text-muted);
}

.card-meta {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  flex-wrap: wrap;
  font-size: 11px;
}

.source-pill {
  display: inline-flex;
  padding: 2px 8px;
  border-radius: var(--radius-full);
  font-weight: 700;
  border: 1px solid transparent;
}

.source-pill.order {
  background-color: var(--color-info-bg);
  color: var(--color-info);
  border-color: var(--color-info-border);
}

.source-pill.direct {
  background-color: var(--color-success-bg);
  color: var(--color-success);
  border-color: var(--color-success-border);
}

.order-ref {
  color: var(--color-text-muted);
}

.amount-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: var(--space-2);
  background-color: var(--color-surface-subtle);
  border-radius: var(--radius-md);
  padding: var(--space-3);
}

.amount-cell {
  display: flex;
  flex-direction: column;
  gap: 2px;
  font-size: 10.5px;
  color: var(--color-text-muted);
}

.amount-cell strong {
  font-size: var(--font-size-xs);
  color: var(--color-text);
}

.card-foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-2);
}

.payment-type {
  font-size: 11px;
  color: var(--color-text-muted);
}

.text-success {
  color: var(--color-success);
}

.text-danger {
  color: var(--color-danger);
}

.text-muted {
  color: var(--color-text-muted);
}
</style>
