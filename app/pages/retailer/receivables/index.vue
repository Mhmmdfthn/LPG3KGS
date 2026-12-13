<script setup lang="ts">
import { formatRupiah, formatDateTime } from '~/composables/useFormatters'
import type { Sale } from '~/types/sales'

definePageMeta({
  layout: 'retailer'
})

const { fetchMyReceivables, fetchSaleDetail } = useSalesPayments()

const filters = reactive({
  q: '',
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

async function load(targetPage = 1) {
  page.value = targetPage
  loading.value = true
  errorMessage.value = ''
  try {
    const result = await fetchMyReceivables({
      page: page.value,
      limit,
      q: filters.q.trim() || undefined,
      from: filters.from || undefined,
      to: filters.to || undefined
    })
    rows.value = result.items
    pagination.value = result.pagination
  } catch (error: unknown) {
    rows.value = []
    errorMessage.value = error instanceof Error ? error.message : 'Gagal memuat tagihan.'
  } finally {
    loading.value = false
  }
}

function resetFilters() {
  filters.q = ''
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
    detailError.value = error instanceof Error ? error.message : 'Gagal memuat rincian tagihan.'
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
  <div class="receivables-page">
    <div class="page-header">
      <div>
        <span class="page-eyebrow">PG-27 · Bon & Tagihan</span>
        <h1 class="page-title">Tagihan Bon Saya</h1>
        <p class="page-desc">
          Tagihan yang masih memiliki sisa saldo beserta riwayat pelunasan yang sudah dicatat petugas.
          Pembayaran baru hanya dapat dicatat oleh Admin atau Karyawan pangkalan.
        </p>
      </div>
      <NuxtLink to="/retailer/transactions">
        <BaseButton variant="secondary" size="sm">
          <AppIcon name="receipt" /> Semua Transaksi
        </BaseButton>
      </NuxtLink>
    </div>

    <div class="tab-links">
      <NuxtLink to="/retailer/transactions" class="tab-link">Transaksi</NuxtLink>
      <NuxtLink to="/retailer/receivables" class="tab-link active">Tagihan / Bon</NuxtLink>
    </div>

    <div class="notice notice-info">
      <AppIcon name="info" size="16" />
      <p>
        Sisa bon dihitung dari total transaksi dikurangi pembayaran yang berhasil dicatat backend.
        Hubungi petugas pangkalan untuk melakukan pembayaran; halaman ini bersifat baca-saja.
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
      title="Gagal Memuat Tagihan"
      :description="errorMessage"
      @retry="load(page)"
    />

    <template v-else>
      <div class="results-bar">
        <p><strong>{{ pagination.total }}</strong> tagihan aktif ditemukan.</p>
        <BaseButton variant="ghost" size="sm" @click="load(page)">
          <AppIcon name="refresh" /> Muat Ulang
        </BaseButton>
      </div>

      <EmptyState
        v-if="rows.length === 0"
        title="Tidak Ada Bon Aktif"
        description="Semua transaksi Anda sudah lunas, atau belum ada transaksi bon yang tercatat."
        icon="check-circle"
      >
        <template #actions>
          <NuxtLink to="/retailer/transactions">
            <BaseButton variant="secondary" size="sm">Lihat Semua Transaksi</BaseButton>
          </NuxtLink>
        </template>
      </EmptyState>

      <template v-else>
        <div class="receivable-list">
          <article v-for="sale in rows" :key="sale.id" class="receivable-card">
            <div class="card-head">
              <div>
                <strong class="sale-number">{{ sale.number }}</strong>
                <span class="sale-date">{{ formatDateTime(sale.created_at) }}</span>
              </div>
              <StatusBadge :status="sale.payment_status" size="sm" />
            </div>

            <div class="balance-hero">
              <span>Sisa Tagihan</span>
              <strong>{{ formatRupiah(sale.balance) }}</strong>
            </div>

            <div class="mini-grid">
              <div class="mini-cell">
                <span>Total</span>
                <strong>{{ formatRupiah(sale.total) }}</strong>
              </div>
              <div class="mini-cell">
                <span>Dibayar</span>
                <strong class="text-success">{{ formatRupiah(sale.paid) }}</strong>
              </div>
            </div>

            <div class="card-meta">
              <span v-if="sale.order_number">Order {{ sale.order_number }}</span>
              <span>{{ sale.payment_type === 'BON' ? 'Bon / bertahap' : 'Tunai' }}</span>
            </div>

            <div class="card-foot">
              <BaseButton variant="secondary" size="sm" @click="openDetail(sale)">
                <AppIcon name="receipt" size="14" /> Lihat Rincian & Pembayaran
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
    grid-template-columns: minmax(0, 1.2fr) minmax(0, 1.4fr);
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

.receivable-list {
  display: grid;
  grid-template-columns: 1fr;
  gap: var(--space-3);
}

@media (min-width: 900px) {
  .receivable-list {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

.receivable-card {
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

.balance-hero {
  display: flex;
  flex-direction: column;
  gap: 2px;
  padding: var(--space-3);
  border-radius: var(--radius-md);
  background-color: var(--color-warning-bg);
  border: 1px solid var(--color-warning-border);
  font-size: 11px;
  color: #92400e;
}

.balance-hero strong {
  font-size: var(--font-size-xl);
  font-weight: 800;
  color: var(--color-danger);
}

.mini-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--space-2);
}

.mini-cell {
  display: flex;
  flex-direction: column;
  gap: 2px;
  font-size: 10.5px;
  color: var(--color-text-muted);
}

.mini-cell strong {
  font-size: var(--font-size-xs);
  color: var(--color-text);
}

.card-meta {
  display: flex;
  gap: var(--space-2);
  flex-wrap: wrap;
  font-size: 11px;
  color: var(--color-text-muted);
}

.card-foot {
  padding-top: var(--space-2);
  border-top: 1px dashed var(--color-border);
  display: flex;
  justify-content: flex-end;
}

.text-success {
  color: var(--color-success);
}
</style>
