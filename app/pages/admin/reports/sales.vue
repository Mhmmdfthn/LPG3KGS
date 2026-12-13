<script setup lang="ts">
import { formatRupiah, formatDateTime } from '~/composables/useFormatters'
import type { RetailerOption, Sale, SalesReportSummary } from '~/types/sales'

definePageMeta({
  layout: 'admin'
})

const { fetchSalesReport, fetchRetailerOptions } = useSalesPayments()
const { showError } = useNotification()

const filters = reactive({
  q: '',
  retailer_id: '',
  source: '',
  payment_status: '',
  from: '',
  to: ''
})

const page = ref(1)
const limit = 15
const summary = ref<SalesReportSummary | null>(null)
const rows = ref<Sale[]>([])
const pagination = ref({ page: 1, limit, total: 0 })
const loading = ref(true)
const errorMessage = ref('')

const retailerOptions = ref<RetailerOption[]>([])
const loadingRetailers = ref(false)

const totalPages = computed(() => Math.ceil(pagination.value.total / limit) || 1)

const sourceOptions = [
  { value: '', label: 'Semua sumber' },
  { value: 'ORDER', label: 'Dari pesanan pengecer' },
  { value: 'DIRECT', label: 'Penjualan langsung' }
]

const statusOptions = [
  { value: '', label: 'Semua status' },
  { value: 'BELUM_DIBAYAR', label: 'Belum dibayar' },
  { value: 'DIBAYAR_SEBAGIAN', label: 'Dibayar sebagian' },
  { value: 'LUNAS', label: 'Lunas' }
]

const retailerSelectOptions = computed(() => [
  { value: '', label: 'Semua pengecer' },
  ...retailerOptions.value.map(retailer => ({
    value: retailer.id,
    label: retailer.business_name ? `${retailer.business_name} — ${retailer.name}` : retailer.name
  }))
])

const summaryCards = computed(() => {
  const data = summary.value
  return [
    {
      label: 'Omzet Penjualan',
      value: data ? formatRupiah(data.total_sales) : formatRupiah(0),
      hint: 'Nilai penjualan pada periode tanggal transaksi.',
      tone: 'primary'
    },
    {
      label: 'Pembayaran Kumulatif',
      value: data ? formatRupiah(data.cumulative_payments) : formatRupiah(0),
      hint: 'Total pembayaran yang tercatat untuk penjualan periode ini.',
      tone: 'success'
    },
    {
      label: 'Sisa Piutang',
      value: data ? formatRupiah(data.remaining_balance) : formatRupiah(0),
      hint: 'Bagian penjualan periode ini yang belum dibayar.',
      tone: 'danger'
    },
    {
      label: 'Kas Masuk Periode',
      value: data ? formatRupiah(data.cash_received_in_period) : formatRupiah(0),
      hint: 'Pembayaran yang diterima pada rentang tanggal bayar.',
      tone: 'info'
    }
  ]
})

async function loadRetailers() {
  loadingRetailers.value = true
  try {
    const result = await fetchRetailerOptions({ limit: 100 })
    retailerOptions.value = result.items
  } catch (error: unknown) {
    showError(error instanceof Error ? error.message : 'Gagal memuat daftar pengecer.')
  } finally {
    loadingRetailers.value = false
  }
}

async function load(targetPage = 1) {
  page.value = targetPage
  loading.value = true
  errorMessage.value = ''
  try {
    const result = await fetchSalesReport({
      page: page.value,
      limit,
      q: filters.q.trim() || undefined,
      retailer_id: filters.retailer_id || undefined,
      source: (filters.source || undefined) as 'ORDER' | 'DIRECT' | undefined,
      payment_status: (filters.payment_status || undefined) as Sale['payment_status'],
      from: filters.from || undefined,
      to: filters.to || undefined
    })
    summary.value = result.summary
    rows.value = result.items
    pagination.value = result.pagination
  } catch (error: unknown) {
    summary.value = null
    rows.value = []
    errorMessage.value = error instanceof Error ? error.message : 'Gagal memuat laporan penjualan.'
  } finally {
    loading.value = false
  }
}

function resetFilters() {
  filters.q = ''
  filters.retailer_id = ''
  filters.source = ''
  filters.payment_status = ''
  filters.from = ''
  filters.to = ''
  load(1)
}

function sourceLabel(sale: Sale): string {
  return sale.source === 'DIRECT' ? 'Penjualan langsung' : 'Pesanan pengecer'
}

onMounted(() => {
  loadRetailers()
  load(1)
})
</script>

<template>
  <div class="report-page">
    <div class="page-header">
      <div>
        <span class="page-eyebrow">PG-18 · Laporan Penjualan</span>
        <h1 class="page-title"><AppIcon name="bar-chart" /> Laporan Penjualan &amp; Kas</h1>
        <p class="page-desc">
          Ringkasan omzet, pembayaran, sisa piutang, dan kas masuk. Nilai mengikuti perhitungan backend.
        </p>
      </div>
      <div class="header-actions">
        <NuxtLink to="/admin/sales">
          <BaseButton variant="secondary" size="sm">
            <AppIcon name="receipt" /> Buku Penjualan
          </BaseButton>
        </NuxtLink>
        <NuxtLink to="/admin/reports/receivables">
          <BaseButton variant="secondary" size="sm">
            <AppIcon name="wallet" /> Laporan Piutang
          </BaseButton>
        </NuxtLink>
      </div>
    </div>

    <div class="notice notice-info">
      <AppIcon name="info" size="16" />
      <p>
        <strong>Omzet dan kas adalah dua ukuran berbeda.</strong>
        Omzet, pembayaran kumulatif, dan sisa piutang mengikuti tanggal transaksi penjualan.
        Kas masuk periode mengikuti tanggal pembayaran diterima, sehingga angkanya bisa berbeda
        pada rentang tanggal yang sama.
      </p>
    </div>

    <div class="filter-card">
      <div class="filter-grid">
        <BaseInput
          v-model="filters.q"
          label="Cari nomor transaksi"
          placeholder="SAL-..."
          @keyup.enter="load(1)"
        />
        <BaseSelect
          v-model="filters.retailer_id"
          label="Pengecer"
          :options="retailerSelectOptions"
          :disabled="loadingRetailers"
        />
        <BaseSelect v-model="filters.source" label="Sumber" :options="sourceOptions" />
        <BaseSelect v-model="filters.payment_status" label="Status Pembayaran" :options="statusOptions" />
        <div class="date-grid">
          <BaseInput v-model="filters.from" type="date" label="Dari Tanggal Transaksi" />
          <BaseInput v-model="filters.to" type="date" label="Sampai Tanggal Transaksi" />
        </div>
      </div>
      <div class="filter-actions">
        <BaseButton variant="secondary" size="sm" @click="resetFilters">Reset</BaseButton>
        <BaseButton variant="primary" size="sm" :loading="loading" @click="load(1)">
          <AppIcon name="search" /> Terapkan Filter
        </BaseButton>
      </div>
    </div>

    <LoadingSkeleton v-if="loading" :count="6" />

    <ErrorState
      v-else-if="errorMessage"
      title="Gagal Memuat Laporan Penjualan"
      :description="errorMessage"
      @retry="load(page)"
    />

    <template v-else>
      <div class="summary-grid">
        <div v-for="card in summaryCards" :key="card.label" class="summary-card" :class="`tone-${card.tone}`">
          <span class="summary-label">{{ card.label }}</span>
          <strong class="summary-value">{{ card.value }}</strong>
          <p class="summary-hint">{{ card.hint }}</p>
        </div>
      </div>

      <div class="results-bar">
        <p>
          <strong>{{ pagination.total }}</strong> transaksi pada periode/filter ini.
        </p>
        <BaseButton variant="ghost" size="sm" @click="load(page)">
          <AppIcon name="refresh" /> Muat Ulang
        </BaseButton>
      </div>

      <EmptyState
        v-if="rows.length === 0"
        title="Belum Ada Transaksi"
        description="Tidak ada penjualan yang sesuai dengan filter. Ubah rentang tanggal atau reset filter."
        icon="bar-chart"
      >
        <template #actions>
          <BaseButton variant="secondary" size="sm" @click="resetFilters">Reset Filter</BaseButton>
        </template>
      </EmptyState>

      <template v-else>
        <div class="table-card hide-mobile">
          <BaseTable>
            <template #head>
              <tr>
                <th>Nomor Transaksi</th>
                <th>Tanggal</th>
                <th>Pengecer</th>
                <th>Sumber</th>
                <th class="text-right">Total</th>
                <th class="text-right">Dibayar</th>
                <th class="text-right">Sisa</th>
                <th>Status</th>
              </tr>
            </template>
            <tr v-for="sale in rows" :key="sale.id">
              <td>
                <NuxtLink :to="`/admin/receivables/${sale.id}`" class="sale-link">{{ sale.number }}</NuxtLink>
              </td>
              <td class="text-muted">{{ formatDateTime(sale.created_at) }}</td>
              <td>
                <div class="retailer-cell">
                  <strong>{{ sale.retailer_name || 'Pembeli langsung' }}</strong>
                  <small v-if="sale.business_name">{{ sale.business_name }}</small>
                  <small v-else-if="sale.order_number">Order {{ sale.order_number }}</small>
                </div>
              </td>
              <td>{{ sourceLabel(sale) }}</td>
              <td class="text-right">{{ formatRupiah(sale.total) }}</td>
              <td class="text-right text-success">{{ formatRupiah(sale.paid) }}</td>
              <td class="text-right" :class="Number(sale.balance) > 0 ? 'text-danger font-bold' : 'text-muted'">
                {{ formatRupiah(sale.balance) }}
              </td>
              <td><StatusBadge :status="sale.payment_status" size="sm" /></td>
            </tr>
          </BaseTable>
        </div>

        <div class="mobile-list hide-desktop">
          <article v-for="sale in rows" :key="sale.id" class="report-card">
            <div class="card-head">
              <div>
                <NuxtLink :to="`/admin/receivables/${sale.id}`" class="sale-link">{{ sale.number }}</NuxtLink>
                <span class="sale-date">{{ formatDateTime(sale.created_at) }}</span>
              </div>
              <StatusBadge :status="sale.payment_status" size="sm" />
            </div>
            <div class="card-body">
              <div class="retailer-line">
                <strong>{{ sale.retailer_name || 'Pembeli langsung' }}</strong>
                <span class="source-label">{{ sourceLabel(sale) }}</span>
              </div>
              <div class="kv"><span>Total</span><strong>{{ formatRupiah(sale.total) }}</strong></div>
              <div class="kv"><span>Dibayar</span><strong class="text-success">{{ formatRupiah(sale.paid) }}</strong></div>
              <div class="kv">
                <span>Sisa</span>
                <strong :class="Number(sale.balance) > 0 ? 'text-danger' : 'text-muted'">{{ formatRupiah(sale.balance) }}</strong>
              </div>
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
  </div>
</template>

<style scoped>
.report-page {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
}

.page-header {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
}

@media (min-width: 900px) {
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
  display: flex;
  align-items: center;
  gap: var(--space-2);
}

.page-desc {
  margin: var(--space-1) 0 0;
  font-size: var(--font-size-sm);
  color: var(--color-text-muted);
  line-height: 1.5;
}

.header-actions {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2);
}

.notice {
  display: flex;
  align-items: flex-start;
  gap: var(--space-2);
  padding: var(--space-3);
  border-radius: var(--radius-md);
  font-size: var(--font-size-xs);
  line-height: 1.5;
}

.notice p {
  margin: 0;
}

.notice-info {
  background-color: var(--color-info-bg);
  border: 1px solid var(--color-info-border);
  color: var(--color-info);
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
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (min-width: 1024px) {
  .filter-grid {
    grid-template-columns: minmax(0, 1.2fr) minmax(0, 1.2fr) minmax(0, 1fr) minmax(0, 1fr);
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

.summary-grid {
  display: grid;
  grid-template-columns: 1fr;
  gap: var(--space-3);
}

@media (min-width: 640px) {
  .summary-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (min-width: 1100px) {
  .summary-grid {
    grid-template-columns: repeat(4, minmax(0, 1fr));
  }
}

.summary-card {
  background-color: var(--color-surface);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
  padding: var(--space-4);
  box-shadow: var(--shadow-xs);
  display: flex;
  flex-direction: column;
  gap: 3px;
  border-top-width: 3px;
}

.summary-card.tone-primary { border-top-color: var(--color-primary-600); }
.summary-card.tone-success { border-top-color: var(--color-success); }
.summary-card.tone-danger { border-top-color: var(--color-danger); }
.summary-card.tone-info { border-top-color: var(--color-info); }

.summary-label {
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  color: var(--color-text-muted);
}

.summary-value {
  font-size: var(--font-size-xl);
  font-weight: 800;
  color: var(--color-text);
  font-variant-numeric: tabular-nums;
}

.summary-hint {
  margin: 0;
  font-size: 11px;
  line-height: 1.4;
  color: var(--color-text-muted);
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

.table-card {
  background-color: var(--color-surface);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
  overflow: hidden;
}

.sale-link {
  font-weight: 700;
  color: var(--color-primary-800);
  text-decoration: none;
}

.sale-link:hover {
  text-decoration: underline;
}

.retailer-cell {
  display: flex;
  flex-direction: column;
  gap: 1px;
}

.retailer-cell small {
  font-size: 11px;
  color: var(--color-text-muted);
}

.mobile-list {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
}

.report-card {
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

.sale-date {
  display: block;
  font-size: 11px;
  color: var(--color-text-muted);
  margin-top: 2px;
}

.card-body {
  display: flex;
  flex-direction: column;
  gap: 5px;
  font-size: var(--font-size-xs);
}

.retailer-line {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
}

.source-label {
  font-size: 10.5px;
  color: var(--color-text-muted);
}

.kv {
  display: flex;
  justify-content: space-between;
  gap: var(--space-2);
  color: var(--color-text-muted);
}

.text-right { text-align: right; }
.text-muted { color: var(--color-text-muted); }
.text-success { color: var(--color-success); }
.text-danger { color: var(--color-danger); }
.font-bold { font-weight: 700; }

.hide-mobile { display: none; }
.hide-desktop { display: flex; }

@media (min-width: 768px) {
  .hide-mobile { display: block; }
  .hide-desktop { display: none; }
}
</style>
