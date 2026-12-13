<script setup lang="ts">
import { formatRupiah, formatDateTime } from '~/composables/useFormatters'
import type { Sale } from '~/types/sales'

definePageMeta({
  layout: 'admin'
})

const { fetchSales } = useSalesPayments()

const filters = reactive({
  q: '',
  source: '',
  payment_status: '',
  from: '',
  to: ''
})

const page = ref(1)
const limit = 15
const rows = ref<Sale[]>([])
const pagination = ref({ page: 1, limit, total: 0 })
const loading = ref(true)
const errorMessage = ref('')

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

async function load(targetPage = 1) {
  page.value = targetPage
  loading.value = true
  errorMessage.value = ''
  try {
    const result = await fetchSales({
      page: page.value,
      limit,
      q: filters.q.trim() || undefined,
      source: (filters.source || undefined) as 'ORDER' | 'DIRECT' | undefined,
      payment_status: (filters.payment_status || undefined) as Sale['payment_status'],
      from: filters.from || undefined,
      to: filters.to || undefined
    })
    rows.value = result.items
    pagination.value = result.pagination
  } catch (error: unknown) {
    rows.value = []
    errorMessage.value = error instanceof Error ? error.message : 'Gagal memuat daftar penjualan.'
  } finally {
    loading.value = false
  }
}

function resetFilters() {
  filters.q = ''
  filters.source = ''
  filters.payment_status = ''
  filters.from = ''
  filters.to = ''
  load(1)
}

function sourceLabel(sale: Sale): string {
  return sale.source === 'DIRECT' ? 'Langsung' : 'Pesanan'
}

onMounted(() => load(1))
</script>

<template>
  <div class="sales-page">
    <div class="page-header">
      <div>
        <span class="page-eyebrow">PG-16 · Buku Penjualan</span>
        <h1 class="page-title"><AppIcon name="receipt" /> Daftar Penjualan</h1>
        <p class="page-desc">
          Seluruh penjualan resmi dari pesanan pengecer maupun penjualan langsung tunai.
          Saldo dan status pembayaran mengikuti perhitungan backend.
        </p>
      </div>
      <NuxtLink to="/admin/sales/direct">
        <BaseButton variant="primary" size="sm">
          <AppIcon name="plus" /> Penjualan Langsung
        </BaseButton>
      </NuxtLink>
    </div>

    <div class="filter-card">
      <div class="filter-grid">
        <BaseInput
          v-model="filters.q"
          label="Cari nomor transaksi"
          placeholder="SAL-..."
          @keyup.enter="load(1)"
        />
        <BaseSelect v-model="filters.source" label="Sumber" :options="sourceOptions" />
        <BaseSelect v-model="filters.payment_status" label="Status Pembayaran" :options="statusOptions" />
        <div class="date-grid">
          <BaseInput v-model="filters.from" type="date" label="Dari Tanggal" />
          <BaseInput v-model="filters.to" type="date" label="Sampai Tanggal" />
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
      title="Gagal Memuat Penjualan"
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
        title="Belum Ada Penjualan"
        description="Tidak ada transaksi yang sesuai dengan filter. Ubah rentang tanggal atau reset filter."
        icon="receipt"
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
                <th>Sumber</th>
                <th>Pengecer / Order</th>
                <th class="text-right">Total</th>
                <th class="text-right">Dibayar</th>
                <th class="text-right">Sisa</th>
                <th>Status</th>
                <th class="text-right">Aksi</th>
              </tr>
            </template>
            <tr v-for="sale in rows" :key="sale.id">
              <td>
                <NuxtLink :to="`/admin/receivables/${sale.id}`" class="sale-link">{{ sale.number }}</NuxtLink>
              </td>
              <td class="text-muted">{{ formatDateTime(sale.created_at) }}</td>
              <td>
                <span :class="['source-pill', sale.source === 'DIRECT' ? 'direct' : 'order']">
                  {{ sourceLabel(sale) }}
                </span>
              </td>
              <td>
                <div class="retailer-cell">
                  <strong>{{ sale.retailer_name || 'Pembeli langsung' }}</strong>
                  <small v-if="sale.business_name">{{ sale.business_name }}</small>
                  <small v-else-if="sale.order_number">Order {{ sale.order_number }}</small>
                </div>
              </td>
              <td class="text-right">{{ formatRupiah(sale.total) }}</td>
              <td class="text-right text-success">{{ formatRupiah(sale.paid) }}</td>
              <td class="text-right" :class="Number(sale.balance) > 0 ? 'text-danger font-bold' : 'text-muted'">
                {{ formatRupiah(sale.balance) }}
              </td>
              <td><StatusBadge :status="sale.payment_status" size="sm" /></td>
              <td class="text-right">
                <NuxtLink :to="`/admin/receivables/${sale.id}`">
                  <BaseButton variant="secondary" size="sm">Lihat</BaseButton>
                </NuxtLink>
              </td>
            </tr>
          </BaseTable>
        </div>

        <div class="mobile-list hide-desktop">
          <article v-for="sale in rows" :key="sale.id" class="sale-card">
            <div class="card-head">
              <div>
                <NuxtLink :to="`/admin/receivables/${sale.id}`" class="sale-link">{{ sale.number }}</NuxtLink>
                <span class="sale-date">{{ formatDateTime(sale.created_at) }}</span>
              </div>
              <StatusBadge :status="sale.payment_status" size="sm" />
            </div>

            <div class="card-body">
              <div class="retailer-line">
                <span class="source-pill" :class="sale.source === 'DIRECT' ? 'direct' : 'order'">{{ sourceLabel(sale) }}</span>
                <strong>{{ sale.retailer_name || 'Pembeli langsung' }}</strong>
              </div>
              <div class="kv"><span>Total</span><strong>{{ formatRupiah(sale.total) }}</strong></div>
              <div class="kv"><span>Dibayar</span><strong class="text-success">{{ formatRupiah(sale.paid) }}</strong></div>
              <div class="kv">
                <span>Sisa</span>
                <strong :class="Number(sale.balance) > 0 ? 'text-danger' : 'text-muted'">{{ formatRupiah(sale.balance) }}</strong>
              </div>
            </div>

            <div class="card-foot">
              <NuxtLink :to="`/admin/receivables/${sale.id}`">
                <BaseButton variant="secondary" size="sm">Lihat Rincian</BaseButton>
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
.sales-page {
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

.source-pill {
  display: inline-flex;
  align-items: center;
  padding: 2px 8px;
  border-radius: var(--radius-full);
  font-size: 10.5px;
  font-weight: 700;
  border: 1px solid transparent;
  white-space: nowrap;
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

.mobile-list {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
}

.sale-card {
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
