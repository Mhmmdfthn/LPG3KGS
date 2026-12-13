<script setup lang="ts">
import { formatRupiah } from '~/composables/useFormatters'
import type { ReceivableReport, ReceivableReportRow, RetailerOption } from '~/types/sales'

definePageMeta({
  layout: 'admin'
})

const { fetchReceivablesReport, fetchRetailerOptions } = useSalesPayments()
const { showError } = useNotification()

const filters = reactive({
  q: '',
  retailer_id: '',
  payment_status: '',
  from: '',
  to: ''
})

const page = ref(1)
const limit = 15
const summary = ref<ReceivableReport['summary'] | null>(null)
const rows = ref<ReceivableReportRow[]>([])
const pagination = ref({ page: 1, limit, total: 0 })
const loading = ref(true)
const errorMessage = ref('')

const retailerOptions = ref<RetailerOption[]>([])
const loadingRetailers = ref(false)

const totalPages = computed(() => Math.ceil(pagination.value.total / limit) || 1)
const activeFilterCount = computed(() =>
  [filters.q, filters.retailer_id, filters.payment_status, filters.from, filters.to]
    .filter(value => String(value).trim() !== '').length
)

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
      label: 'Pokok Piutang',
      value: data ? formatRupiah(data.principal) : formatRupiah(0),
      hint: 'Total nilai transaksi piutang pada periode/filter ini.',
      tone: 'primary'
    },
    {
      label: 'Sudah Dibayar',
      value: data ? formatRupiah(data.paid) : formatRupiah(0),
      hint: 'Pembayaran yang sudah tercatat untuk transaksi tersebut.',
      tone: 'success'
    },
    {
      label: 'Sisa Piutang',
      value: data ? formatRupiah(data.balance) : formatRupiah(0),
      hint: 'Saldo yang masih harus ditagih ke pengecer.',
      tone: 'danger'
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
    const result = await fetchReceivablesReport({
      page: page.value,
      limit,
      q: filters.q.trim() || undefined,
      retailer_id: filters.retailer_id || undefined,
      payment_status: (filters.payment_status || undefined) as 'BELUM_DIBAYAR' | 'DIBAYAR_SEBAGIAN' | 'LUNAS' | undefined,
      from: filters.from || undefined,
      to: filters.to || undefined
    })
    summary.value = result.summary
    rows.value = result.items
    pagination.value = result.pagination
  } catch (error: unknown) {
    summary.value = null
    rows.value = []
    errorMessage.value = error instanceof Error ? error.message : 'Gagal memuat laporan piutang.'
  } finally {
    loading.value = false
  }
}

function resetFilters() {
  filters.q = ''
  filters.retailer_id = ''
  filters.payment_status = ''
  filters.from = ''
  filters.to = ''
  load(1)
}

function receivablesLink(row: ReceivableReportRow): string {
  return `/admin/receivables?retailer_id=${encodeURIComponent(row.retailer_id)}`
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
        <span class="page-eyebrow">PG-20 · Laporan Piutang</span>
        <h1 class="page-title"><AppIcon name="wallet" /> Laporan Piutang Pengecer</h1>
        <p class="page-desc">
          Rekap pokok piutang, pembayaran, dan sisa tagihan per pengecer. Seluruh angka berasal dari saldo backend.
        </p>
      </div>
      <div class="header-actions">
        <NuxtLink to="/admin/receivables">
          <BaseButton variant="secondary" size="sm">
            <AppIcon name="wallet" /> Piutang &amp; Pembayaran
          </BaseButton>
        </NuxtLink>
        <NuxtLink to="/admin/reports/sales">
          <BaseButton variant="secondary" size="sm">
            <AppIcon name="bar-chart" /> Laporan Penjualan
          </BaseButton>
        </NuxtLink>
      </div>
    </div>

    <div class="notice notice-info">
      <AppIcon name="info" size="16" />
      <p>
        <strong>Laporan memuat semua transaksi pengecer, termasuk yang sudah lunas.</strong>
        Ini menjaga pokok piutang, pembayaran, dan sisa saldo tetap dapat direkonsiliasi.
        Pilih status pembayaran untuk mempersempit data; rentang tanggal mengikuti tanggal
        transaksi penjualan, bukan tanggal pembayaran.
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
        <BaseSelect
          v-model="filters.payment_status"
          label="Status Pembayaran"
          :options="statusOptions"
          helper-text="Kosongkan untuk menampilkan semua transaksi, termasuk yang lunas."
        />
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
      title="Gagal Memuat Laporan Piutang"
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
          <strong>{{ pagination.total }}</strong> pengecer dengan transaksi sesuai filter.
          <span v-if="activeFilterCount > 0">({{ activeFilterCount }} filter aktif)</span>
        </p>
        <BaseButton variant="ghost" size="sm" @click="load(page)">
          <AppIcon name="refresh" /> Muat Ulang
        </BaseButton>
      </div>

      <EmptyState
        v-if="rows.length === 0"
        title="Belum Ada Transaksi Pengecer"
        description="Tidak ada transaksi pengecer yang sesuai dengan filter. Ubah status atau rentang tanggal, lalu coba lagi."
        icon="wallet"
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
                <th>Pengecer</th>
                <th class="text-right">Transaksi</th>
                <th class="text-right">Pokok Piutang</th>
                <th class="text-right">Sudah Dibayar</th>
                <th class="text-right">Sisa Piutang</th>
                <th class="text-right">Aksi</th>
              </tr>
            </template>
            <tr v-for="row in rows" :key="row.retailer_id">
              <td>
                <div class="retailer-cell">
                  <strong>{{ row.business_name || row.name }}</strong>
                  <small v-if="row.business_name">{{ row.name }}</small>
                </div>
              </td>
              <td class="text-right">{{ row.transaction_count }}</td>
              <td class="text-right">{{ formatRupiah(row.principal) }}</td>
              <td class="text-right text-success">{{ formatRupiah(row.paid) }}</td>
              <td class="text-right" :class="Number(row.balance) > 0 ? 'text-danger font-bold' : 'text-muted'">
                {{ formatRupiah(row.balance) }}
              </td>
              <td class="text-right">
                <NuxtLink :to="receivablesLink(row)">
                  <BaseButton variant="secondary" size="sm">Lihat Tagihan</BaseButton>
                </NuxtLink>
              </td>
            </tr>
          </BaseTable>
        </div>

        <div class="mobile-list hide-desktop">
          <article v-for="row in rows" :key="row.retailer_id" class="report-card">
            <div class="card-head">
              <div class="retailer-cell">
                <strong>{{ row.business_name || row.name }}</strong>
                <small v-if="row.business_name">{{ row.name }}</small>
              </div>
              <span class="tx-count">{{ row.transaction_count }} transaksi</span>
            </div>
            <div class="card-body">
              <div class="kv"><span>Pokok piutang</span><strong>{{ formatRupiah(row.principal) }}</strong></div>
              <div class="kv"><span>Sudah dibayar</span><strong class="text-success">{{ formatRupiah(row.paid) }}</strong></div>
              <div class="kv">
                <span>Sisa piutang</span>
                <strong :class="Number(row.balance) > 0 ? 'text-danger' : 'text-muted'">{{ formatRupiah(row.balance) }}</strong>
              </div>
            </div>
            <div class="card-foot">
              <NuxtLink :to="receivablesLink(row)">
                <BaseButton variant="secondary" size="sm">
                  <AppIcon name="arrow-right" /> Lihat Tagihan
                </BaseButton>
              </NuxtLink>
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
    grid-template-columns: minmax(0, 1.2fr) minmax(0, 1.2fr) minmax(0, 1fr) minmax(0, 1.4fr);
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
    grid-template-columns: repeat(3, minmax(0, 1fr));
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

.tx-count {
  font-size: 11px;
  font-weight: 600;
  color: var(--color-text-muted);
  white-space: nowrap;
}

.card-body {
  display: flex;
  flex-direction: column;
  gap: 5px;
  font-size: var(--font-size-xs);
}

.kv {
  display: flex;
  justify-content: space-between;
  gap: var(--space-2);
  color: var(--color-text-muted);
}

.card-foot {
  display: flex;
  justify-content: flex-end;
  padding-top: var(--space-2);
  border-top: 1px dashed var(--color-border);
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
