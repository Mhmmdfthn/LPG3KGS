<script setup lang="ts">
import { formatRupiah, formatDateTime } from '~/composables/useFormatters'
import type { PaymentRecord, RetailerOption, Sale } from '~/types/sales'

interface Props {
  role: 'admin' | 'staff'
}

const props = defineProps<Props>()

const { fetchReceivables, fetchRetailerOptions, fetchPayments } = useSalesPayments()
const { showError } = useNotification()
const route = useRoute()

const basePath = computed(() => (props.role === 'admin' ? '/admin/receivables' : '/staff/payments'))

const filters = reactive({
  q: '',
  payment_status: '',
  // Mendukung tautan dari laporan piutang: /admin/receivables?retailer_id=...
  retailer_id: typeof route.query.retailer_id === 'string' ? route.query.retailer_id : '',
  from: '',
  to: ''
})

const page = ref(1)
const limit = 10
const rows = ref<Sale[]>([])
const pagination = ref({ page: 1, limit, total: 0 })
const loading = ref(false)
const loadError = ref('')
const hasLoaded = ref(false)

const retailerOptions = ref<RetailerOption[]>([])
const retailerQuery = ref('')
const loadingRetailers = ref(false)

const staffMode = ref<'retailer' | 'sale'>('retailer')
const staffSaleQuery = ref('')

const paymentHistory = ref<PaymentRecord[]>([])
const loadingPayments = ref(false)

const totalPages = computed(() => Math.ceil(pagination.value.total / limit) || 1)

const retailerSelectOptions = computed(() =>
  retailerOptions.value.map(retailer => ({
    value: retailer.id,
    label: retailer.business_name ? `${retailer.business_name} — ${retailer.name}` : retailer.name
  }))
)

const paymentStatusOptions = [
  { value: '', label: 'Hanya yang bersaldo' },
  { value: 'BELUM_DIBAYAR', label: 'Belum dibayar' },
  { value: 'DIBAYAR_SEBAGIAN', label: 'Dibayar sebagian' },
  { value: 'LUNAS', label: 'Lunas (riwayat)' }
]

const saleNumberPattern = /^SAL-[A-F0-9-]{36}$/i

async function loadRetailers() {
  loadingRetailers.value = true
  try {
    const result = await fetchRetailerOptions({
      q: retailerQuery.value.trim() || undefined,
      limit: 50
    })
    retailerOptions.value = result.items
  } catch (error: unknown) {
    showError(error instanceof Error ? error.message : 'Gagal memuat daftar pengecer.')
  } finally {
    loadingRetailers.value = false
  }
}

async function loadReceivables(targetPage = 1) {
  if (props.role === 'staff') {
    if (staffMode.value === 'retailer' && !filters.retailer_id) {
      loadError.value = 'Pilih pengecer terlebih dahulu untuk menampilkan tagihan.'
      rows.value = []
      return
    }
    if (staffMode.value === 'sale' && !saleNumberPattern.test(staffSaleQuery.value.trim())) {
      loadError.value = 'Masukkan nomor transaksi lengkap dengan format SAL-... untuk mencari tagihan.'
      rows.value = []
      return
    }
  }

  page.value = targetPage
  loading.value = true
  loadError.value = ''

  try {
    const result = await fetchReceivables({
      page: page.value,
      limit,
      q: props.role === 'staff'
        ? (staffMode.value === 'sale' ? staffSaleQuery.value.trim().toUpperCase() : undefined)
        : (filters.q.trim() || undefined),
      retailer_id: filters.retailer_id || undefined,
      payment_status: (filters.payment_status || undefined) as 'BELUM_DIBAYAR' | 'DIBAYAR_SEBAGIAN' | 'LUNAS' | undefined,
      from: filters.from || undefined,
      to: filters.to || undefined
    })
    rows.value = result.items
    pagination.value = result.pagination
    hasLoaded.value = true
  } catch (error: unknown) {
    loadError.value = error instanceof Error ? error.message : 'Gagal memuat daftar piutang.'
    rows.value = []
    hasLoaded.value = true
  } finally {
    loading.value = false
  }
}

function applyFilters() {
  loadReceivables(1)
}

function resetFilters() {
  filters.q = ''
  filters.payment_status = ''
  filters.retailer_id = ''
  filters.from = ''
  filters.to = ''
  retailerQuery.value = ''
  staffSaleQuery.value = ''
  hasLoaded.value = false
  rows.value = []
  pagination.value = { page: 1, limit, total: 0 }
  if (props.role === 'admin') loadReceivables(1)
}

function switchStaffMode(mode: 'retailer' | 'sale') {
  staffMode.value = mode
  // Filter mode sebelumnya tidak boleh ikut terkirim; backend akan menggabungkan
  // retailer_id dan q sehingga pencarian nomor transaksi bisa kosong.
  if (mode === 'sale') filters.retailer_id = ''
  else staffSaleQuery.value = ''
  loadError.value = ''
  rows.value = []
  pagination.value = { page: 1, limit, total: 0 }
  hasLoaded.value = false
}

async function loadPaymentHistory() {
  if (props.role !== 'admin') return
  loadingPayments.value = true
  try {
    paymentHistory.value = (await fetchPayments({ page: 1, limit: 5 })).items
  } catch {
    paymentHistory.value = []
  } finally {
    loadingPayments.value = false
  }
}

function statusTone(status?: string): string {
  if (status === 'LUNAS') return 'tone-success'
  if (status === 'DIBAYAR_SEBAGIAN') return 'tone-info'
  return 'tone-warning'
}

function methodLabel(method?: string): string {
  return { TUNAI: 'Tunai', TRANSFER: 'Transfer', LAINNYA: 'Lainnya' }[method || ''] || method || '-'
}

onMounted(() => {
  loadRetailers()
  if (props.role === 'admin') {
    loadReceivables(1)
    loadPaymentHistory()
  }
})
</script>

<template>
  <div class="receivables-page">
    <div class="page-header">
      <div>
        <span class="page-eyebrow">PG-17 · Pembayaran Bon</span>
        <h1 class="page-title">
          <AppIcon name="wallet" /> {{ role === 'admin' ? 'Piutang & Pembayaran Bon' : 'Pencatatan Pembayaran Bon' }}
        </h1>
        <p class="page-desc">
          {{ role === 'admin'
            ? 'Pantau tagihan pengecer, catat pembayaran, dan periksa sisa piutang berdasarkan saldo dari backend.'
            : 'Cari tagihan pengecer atau nomor transaksi untuk mencatat pembayaran. Total piutang seluruh usaha hanya terlihat oleh Admin.' }}
        </p>
      </div>
      <NuxtLink to="/admin/reports/receivables" v-if="role === 'admin'">
        <BaseButton variant="secondary" size="sm">
          <AppIcon name="bar-chart" /> Laporan Piutang
        </BaseButton>
      </NuxtLink>
    </div>

    <!-- Mode Karyawan: pencarian terarah -->
    <div v-if="role === 'staff'" class="search-card">
      <div class="notice notice-info">
        <AppIcon name="info" size="16" />
        <p>
          <strong>Pencarian terarah.</strong>
          Karyawan tidak menerima agregat piutang seluruh usaha. Pilih pengecer atau masukkan
          nomor transaksi lengkap (contoh: <code>SAL-...</code>) untuk membuka tagihan.
        </p>
      </div>

      <div class="mode-tabs" role="tablist" aria-label="Metode pencarian tagihan">
        <button
          type="button"
          :class="['mode-tab', { active: staffMode === 'retailer' }]"
          @click="switchStaffMode('retailer')"
        >
          <AppIcon name="users" size="15" /> Pilih Pengecer
        </button>
        <button
          type="button"
          :class="['mode-tab', { active: staffMode === 'sale' }]"
          @click="switchStaffMode('sale')"
        >
          <AppIcon name="receipt" size="15" /> Nomor Transaksi
        </button>
      </div>

      <div v-if="staffMode === 'retailer'" class="staff-search-grid">
        <div class="retailer-search-row">
          <BaseInput
            v-model="retailerQuery"
            label="Cari nama pengecer (opsional)"
            placeholder="Contoh: Nama pengecer"
            @keyup.enter="loadRetailers"
          />
          <BaseButton variant="secondary" size="md" :loading="loadingRetailers" @click="loadRetailers">
            <AppIcon name="search" /> Cari
          </BaseButton>
        </div>

        <BaseSelect
          v-model="filters.retailer_id"
          label="Pilih Pengecer Aktif"
          placeholder="Pilih pengecer"
          :options="retailerSelectOptions"
          :disabled="loadingRetailers || retailerSelectOptions.length === 0"
          helper-text="Daftar hanya memuat akun pengecer berstatus aktif."
          required
        />

        <BaseButton variant="primary" size="md" :loading="loading" @click="applyFilters">
          Tampilkan Tagihan
        </BaseButton>
      </div>

      <div v-else class="sale-search-row">
        <BaseInput
          v-model="staffSaleQuery"
          label="Nomor Transaksi Lengkap"
          placeholder="SAL-XXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXX"
          helper-text="Masukkan nomor bukti penjualan lengkap, bukan sebagian."
          @keyup.enter="applyFilters"
        />
        <BaseButton variant="primary" size="md" :loading="loading" @click="applyFilters">
          Cari Tagihan
        </BaseButton>
      </div>

      <p v-if="loadError" class="form-error">{{ loadError }}</p>
    </div>

    <!-- Filter Admin -->
    <div v-else class="filter-card">
      <div class="filter-grid">
        <BaseInput
          v-model="filters.q"
          label="Cari nomor transaksi"
          placeholder="SAL-..."
          @keyup.enter="applyFilters"
        />
        <BaseSelect
          v-model="filters.retailer_id"
          label="Pengecer"
          placeholder="Semua pengecer"
          :options="retailerSelectOptions"
        />
        <BaseSelect
          v-model="filters.payment_status"
          label="Status Pembayaran"
          :options="paymentStatusOptions"
        />
        <div class="date-grid">
          <BaseInput v-model="filters.from" type="date" label="Dari Tanggal" />
          <BaseInput v-model="filters.to" type="date" label="Sampai Tanggal" />
        </div>
      </div>
      <div class="filter-actions">
        <BaseButton variant="secondary" size="sm" @click="resetFilters">Reset</BaseButton>
        <BaseButton variant="primary" size="sm" :loading="loading" @click="applyFilters">
          <AppIcon name="search" /> Terapkan Filter
        </BaseButton>
      </div>
    </div>

    <!-- Hasil -->
    <LoadingSkeleton v-if="loading" :count="5" />

    <ErrorState
      v-else-if="loadError && hasLoaded"
      title="Gagal Memuat Tagihan"
      :description="loadError"
      @retry="loadReceivables(page)"
    />

    <template v-else-if="hasLoaded">
      <div class="results-bar">
        <p>
          <strong>{{ pagination.total }}</strong> tagihan ditemukan
          <span v-if="role === 'admin'"> sesuai filter</span>.
        </p>
        <BaseButton variant="ghost" size="sm" @click="loadReceivables(page)">
          <AppIcon name="refresh" /> Muat Ulang
        </BaseButton>
      </div>

      <EmptyState
        v-if="rows.length === 0"
        title="Tidak Ada Tagihan Ditemukan"
        description="Belum ada tagihan yang sesuai. Periksa kembali pengecer, nomor transaksi, atau filter tanggal."
        icon="receipt"
      >
        <template #actions>
          <BaseButton variant="secondary" size="sm" @click="resetFilters">Reset Pencarian</BaseButton>
        </template>
      </EmptyState>

      <template v-else>
        <!-- Desktop -->
        <div class="table-card hide-mobile">
          <BaseTable>
            <template #head>
              <tr>
                <th>Nomor Transaksi</th>
                <th>Tanggal</th>
                <th>Pengecer</th>
                <th>Order</th>
                <th class="text-right">Total</th>
                <th class="text-right">Dibayar</th>
                <th class="text-right">Sisa Piutang</th>
                <th>Status</th>
                <th class="text-right">Aksi</th>
              </tr>
            </template>
            <tr v-for="sale in rows" :key="sale.id">
              <td>
                <NuxtLink :to="`${basePath}/${sale.id}`" class="sale-link">{{ sale.number }}</NuxtLink>
              </td>
              <td class="text-muted">{{ formatDateTime(sale.created_at) }}</td>
              <td>
                <div class="retailer-cell">
                  <strong>{{ sale.retailer_name || '-' }}</strong>
                  <small v-if="sale.business_name">{{ sale.business_name }}</small>
                </div>
              </td>
              <td>
                <span v-if="sale.order_number">{{ sale.order_number }}</span>
                <span v-else class="text-muted">Penjualan langsung</span>
              </td>
              <td class="text-right">{{ formatRupiah(sale.total) }}</td>
              <td class="text-right text-success">{{ formatRupiah(sale.paid) }}</td>
              <td class="text-right font-bold" :class="Number(sale.balance) > 0 ? 'text-danger' : 'text-muted'">
                {{ formatRupiah(sale.balance) }}
              </td>
              <td><StatusBadge :status="sale.payment_status" size="sm" /></td>
              <td class="text-right">
                <NuxtLink :to="`${basePath}/${sale.id}`">
                  <BaseButton variant="primary" size="sm">
                    {{ Number(sale.balance) > 0 ? 'Catat Bayar' : 'Lihat' }}
                  </BaseButton>
                </NuxtLink>
              </td>
            </tr>
          </BaseTable>
        </div>

        <!-- Mobile -->
        <div class="mobile-list hide-desktop">
          <article v-for="sale in rows" :key="sale.id" class="rec-card">
            <div class="rec-head">
              <div>
                <NuxtLink :to="`${basePath}/${sale.id}`" class="sale-link">{{ sale.number }}</NuxtLink>
                <span class="rec-date">{{ formatDateTime(sale.created_at) }}</span>
              </div>
              <StatusBadge :status="sale.payment_status" size="sm" />
            </div>

            <div class="rec-body">
              <div class="retailer-line">
                <AppIcon name="user" size="14" />
                <strong>{{ sale.retailer_name || '-' }}</strong>
                <span v-if="sale.business_name" class="text-muted">({{ sale.business_name }})</span>
              </div>
              <div class="kv">
                <span>Total transaksi</span>
                <strong>{{ formatRupiah(sale.total) }}</strong>
              </div>
              <div class="kv">
                <span>Sudah dibayar</span>
                <strong class="text-success">{{ formatRupiah(sale.paid) }}</strong>
              </div>
              <div class="kv">
                <span>Sisa piutang</span>
                <strong :class="Number(sale.balance) > 0 ? 'text-danger' : 'text-muted'">{{ formatRupiah(sale.balance) }}</strong>
              </div>
            </div>

            <div class="rec-foot">
              <NuxtLink :to="`${basePath}/${sale.id}`">
                <BaseButton variant="primary" size="sm">
                  <AppIcon :name="Number(sale.balance) > 0 ? 'wallet' : 'receipt'" />
                  {{ Number(sale.balance) > 0 ? 'Catat Pembayaran' : 'Lihat Rincian' }}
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
          @update:page="loadReceivables"
        />
      </template>

      <!-- Riwayat pembayaran terbaru khusus admin -->
      <BaseCard
        v-if="role === 'admin'"
        title="Riwayat Pembayaran Terbaru"
        subtitle="Pembayaran yang sudah dikonfirmasi backend"
        class="history-card"
      >
        <LoadingSkeleton v-if="loadingPayments" :count="3" />
        <div v-else-if="paymentHistory.length === 0" class="text-sm text-muted">
          Belum ada pembayaran tercatat.
        </div>
        <ul v-else class="payment-history-list">
          <li v-for="payment in paymentHistory" :key="payment.id" class="payment-history-item">
            <div class="ph-main">
              <strong>{{ payment.number }}</strong>
              <span class="text-muted">{{ payment.sale_number }}</span>
            </div>
            <div class="ph-meta">
              <span>{{ payment.retailer_name || '-' }}</span>
              <span>{{ methodLabel(payment.method) }} · {{ formatDateTime(payment.paid_at) }}</span>
            </div>
            <strong class="ph-amount text-success">{{ formatRupiah(payment.amount) }}</strong>
          </li>
        </ul>
      </BaseCard>
    </template>

    <EmptyState
      v-else-if="role === 'staff'"
      title="Mulai Pencarian Tagihan"
      description="Pilih pengecer atau masukkan nomor transaksi lengkap untuk menampilkan tagihan yang bisa dicatat pembayarannya."
      icon="search"
    />
  </div>
</template>

<style scoped>
.receivables-page {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
}

.page-header {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
}

@media (min-width: 768px) {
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

.search-card,
.filter-card {
  background-color: var(--color-surface);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
  padding: var(--space-4);
  box-shadow: var(--shadow-xs);
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
}

.mode-tabs {
  display: flex;
  gap: var(--space-2);
  flex-wrap: wrap;
}

.mode-tab {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 8px 14px;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-full);
  font-size: var(--font-size-xs);
  font-weight: 600;
  color: var(--color-text-muted);
  background-color: var(--color-surface-subtle);
}

.mode-tab.active {
  background-color: var(--color-primary-600);
  border-color: var(--color-primary-600);
  color: #ffffff;
}

.staff-search-grid {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
}

.retailer-search-row {
  display: flex;
  gap: var(--space-2);
  align-items: flex-start;
}

.retailer-search-row :deep(.form-group) {
  margin-bottom: 0;
}

.sale-search-row {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
}

.sale-search-row :deep(.form-group) {
  margin-bottom: 0;
}

.form-error {
  margin: 0;
  font-size: var(--font-size-xs);
  color: var(--color-danger);
  font-weight: 600;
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
    grid-template-columns: minmax(0, 1.2fr) minmax(0, 1fr) minmax(0, 1fr) minmax(0, 1.4fr);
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
  margin-top: var(--space-1);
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

.rec-card {
  background-color: var(--color-surface);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
  padding: var(--space-4);
  box-shadow: var(--shadow-xs);
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
}

.rec-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: var(--space-2);
  padding-bottom: var(--space-2);
  border-bottom: 1px solid var(--color-border);
}

.rec-date {
  display: block;
  font-size: 11px;
  color: var(--color-text-muted);
  margin-top: 2px;
}

.rec-body {
  display: flex;
  flex-direction: column;
  gap: 5px;
  font-size: var(--font-size-xs);
}

.retailer-line {
  display: flex;
  align-items: center;
  gap: 5px;
  flex-wrap: wrap;
}

.kv {
  display: flex;
  justify-content: space-between;
  gap: var(--space-2);
  color: var(--color-text-muted);
}

.rec-foot {
  display: flex;
  justify-content: flex-end;
  padding-top: var(--space-2);
  border-top: 1px dashed var(--color-border);
}

.payment-history-list {
  list-style: none;
  display: flex;
  flex-direction: column;
}

.payment-history-item {
  display: grid;
  grid-template-columns: 1fr auto;
  gap: 2px var(--space-3);
  padding: var(--space-2) 0;
  border-bottom: 1px dashed var(--color-border);
  font-size: var(--font-size-xs);
}

.payment-history-item:last-child {
  border-bottom: none;
}

.ph-main {
  display: flex;
  gap: var(--space-2);
  align-items: baseline;
}

.ph-meta {
  grid-column: 1 / 2;
  display: flex;
  flex-direction: column;
  gap: 1px;
  color: var(--color-text-muted);
}

.ph-amount {
  grid-row: 1 / 3;
  grid-column: 2 / 3;
  align-self: center;
  font-size: var(--font-size-sm);
}

.history-card {
  margin-top: var(--space-2);
}

.text-right {
  text-align: right;
}

.text-muted {
  color: var(--color-text-muted);
}

.text-success {
  color: var(--color-success);
}

.text-danger {
  color: var(--color-danger);
}

.font-bold {
  font-weight: 700;
}

.hide-mobile {
  display: none;
}

.hide-desktop {
  display: flex;
}

@media (min-width: 768px) {
  .hide-mobile {
    display: block;
  }

  .hide-desktop {
    display: none;
  }
}
</style>
