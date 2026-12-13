<script setup lang="ts">
import type { Product } from '~/types/models'
import type { Sale } from '~/types/sales'

definePageMeta({
  layout: 'admin'
})

const { showSuccess, showInfo } = useNotification()
const { api } = useApi()
const { fetchSalesReport } = useSalesPayments()
const dashboard = ref<any>(null)
const orders = ref<any[]>([])
const salesTrend = ref<Sale[]>([])
const chartLoading = ref(true)
const chartError = ref('')
const chartRange = ref<'7' | '14'>('7')

function toJakartaDateKey(date: Date) {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Jakarta',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  }).formatToParts(date)
  const get = (type: string) => parts.find(part => part.type === type)?.value
  return `${get('year')}-${get('month')}-${get('day')}`
}

function buildDateKeys(days: number) {
  const today = new Date()
  return Array.from({ length: days }, (_, index) => {
    const date = new Date(today)
    date.setDate(today.getDate() - (days - 1 - index))
    return toJakartaDateKey(date)
  })
}

const salesTrendData = computed(() => {
  const days = Number(chartRange.value)
  const keys = buildDateKeys(days)
  const totals = new Map<string, number>()

  keys.forEach(key => totals.set(key, 0))
  salesTrend.value.forEach(sale => {
    const key = toJakartaDateKey(new Date(sale.created_at))
    if (totals.has(key)) totals.set(key, (totals.get(key) || 0) + Number(sale.total || 0))
  })

  return keys.map(key => ({
    key,
    label: new Intl.DateTimeFormat('id-ID', {
      timeZone: 'Asia/Jakarta',
      weekday: days === 7 ? 'short' : undefined,
      day: 'numeric',
      month: days === 7 ? undefined : 'short'
    }).format(new Date(`${key}T12:00:00+07:00`)),
    value: totals.get(key) || 0
  }))
})

const salesChartMax = computed(() =>
  Math.max(...salesTrendData.value.map(item => item.value), 1)
)

function salesBarHeight(value: number) {
  return value <= 0 ? 3 : Math.max(8, Math.round((value / salesChartMax.value) * 100))
}

const stockChartData = computed(() => {
  const inventory = (dashboard.value?.inventory || []) as Product[]
  return [...inventory]
    .sort((a, b) => Number(b.available_qty || 0) - Number(a.available_qty || 0))
    .slice(0, 8)
    .map(product => {
      const full = Number(product.full_qty || 0)
      const reserved = Number(product.reserved_qty || 0)
      const available = Number(product.available_qty || 0)
      return {
        id: product.id,
        name: product.name,
        full,
        reserved,
        available,
        lowStock: product.low_stock
      }
    })
})

const stockChartMax = computed(() =>
  Math.max(...stockChartData.value.flatMap(item => [item.full, item.reserved, item.available]), 1)
)

function stockBarWidth(value: number) {
  return value <= 0 ? 2 : Math.max(3, Math.round((value / stockChartMax.value) * 100))
}

async function refreshDashboard() {
  chartLoading.value = true
  chartError.value = ''
  try {
    const [dashboardData, queue] = await Promise.all([
      api('/dashboard'),
      api<{ items: any[] }>('/orders?limit=8')
    ])
    dashboard.value = dashboardData
    orders.value = queue.items

    try {
      const keys = buildDateKeys(Number(chartRange.value))
      const report = await fetchSalesReport({
        from: keys[0],
        to: keys[keys.length - 1],
        page: 1,
        limit: 100
      })
      salesTrend.value = report.items
    } catch (error: unknown) {
      salesTrend.value = []
      chartError.value = error instanceof Error ? error.message : 'Gagal memuat tren penjualan.'
    }
  } catch (error: unknown) {
    chartError.value = error instanceof Error ? error.message : 'Gagal memuat data grafik dashboard.'
  } finally {
    chartLoading.value = false
  }
}
watch(chartRange, () => refreshDashboard())
onMounted(() => refreshDashboard())

</script>

<template>
  <div class="admin-preview">
    <!-- Page Header -->
    <div class="page-top-bar">
      <div>
        <div class="page-badge-wrap">
          <span class="badge badge-emerald">Panel Manajemen Pemilik</span>
        </div>
        <h1 class="page-heading">Dashboard Pangkalan LPG</h1>
        <p class="page-subheading">Ringkasan kondisi usaha, ketersediaan stok tabung, pesanan aktif, dan piutang pangkalan.</p>
      </div>

      <div class="top-actions">
        <BaseButton variant="secondary" size="sm" @click="navigateTo('/preview-components')">
          <AppIcon name="layout-grid" /> Galeri Komponen
        </BaseButton>
        <BaseButton variant="primary" size="sm" @click="refreshDashboard().then(() => showSuccess('Data dashboard disinkronkan!'))">
          <AppIcon name="refresh" /> Sinkronkan Data
        </BaseButton>
      </div>
    </div>

    <!-- Alert Stok Minimum jika ada produk menipis -->
    <div v-if="dashboard?.inventory?.some((p: Product) => p.low_stock)" class="alert-banner">
      <div class="alert-icon-box"><AppIcon name="alert-triangle" :size="20" /></div>
      <div class="alert-content">
        <strong>Peringatan Stok Minimum:</strong>
        <span>{{ dashboard.inventory.filter((p: Product) => p.low_stock).map((p: Product) => `${p.name}: ${p.available_qty} tabung`).join(', ') }}</span>
      </div>
      <NuxtLink to="/admin/inventory" class="alert-link">Kelola Stok <AppIcon name="arrow-right" size="14" /></NuxtLink>
    </div>

    <div class="analytics-grid mb-6">
      <BaseCard class="sales-chart-card">
        <template #header>
          <div class="chart-card-header">
            <div>
              <span class="chart-eyebrow">Omzet aktual</span>
              <h2 class="chart-title">Tren Penjualan</h2>
            </div>
            <div class="range-toggle" aria-label="Rentang grafik penjualan">
              <button
                type="button"
                :class="{ active: chartRange === '7' }"
                @click="chartRange = '7'"
              >
                7 Hari
              </button>
              <button
                type="button"
                :class="{ active: chartRange === '14' }"
                @click="chartRange = '14'"
              >
                14 Hari
              </button>
            </div>
          </div>
        </template>

        <div v-if="chartLoading" class="chart-state">Memuat tren penjualan...</div>
        <div v-else-if="chartError" class="chart-state chart-error">{{ chartError }}</div>
        <div v-else class="sales-chart" role="img" aria-label="Grafik batang omzet penjualan harian">
          <div class="sales-chart-scale">
            <span>{{ formatRupiah(salesChartMax).replace('Rp', '') }}</span>
            <span>{{ formatRupiah(Math.round(salesChartMax / 2)).replace('Rp', '') }}</span>
            <span>0</span>
          </div>
          <div class="sales-chart-bars">
            <div
              v-for="item in salesTrendData"
              :key="item.key"
              class="sales-bar-column"
              :title="`${item.label}: ${formatRupiah(item.value)}`"
            >
              <div class="sales-bar-track">
                <div
                  class="sales-bar"
                  :class="{ 'is-zero': item.value <= 0 }"
                  :style="{ height: `${salesBarHeight(item.value)}%` }"
                >
                  <span v-if="item.value > 0" class="sales-bar-tooltip">{{ formatRupiah(item.value) }}</span>
                </div>
              </div>
              <span class="sales-bar-label">{{ item.label }}</span>
            </div>
          </div>
        </div>
      </BaseCard>

      <BaseCard class="stock-chart-card">
        <template #header>
          <div class="chart-card-header">
            <div>
              <span class="chart-eyebrow">Saldo operasional</span>
              <h2 class="chart-title">Stok per Produk</h2>
            </div>
            <NuxtLink to="/admin/inventory" class="chart-link">
              Detail <AppIcon name="arrow-right" size="13" />
            </NuxtLink>
          </div>
          <div class="stock-legend">
            <span><i class="legend-dot full"></i>Penuh</span>
            <span><i class="legend-dot reserved"></i>Dialokasikan</span>
            <span><i class="legend-dot available"></i>Tersedia</span>
          </div>
        </template>

        <div v-if="chartLoading" class="chart-state">Memuat saldo stok...</div>
        <div v-else-if="stockChartData.length === 0" class="chart-state">Belum ada data stok.</div>
        <div v-else class="stock-chart">
          <div v-for="item in stockChartData" :key="item.id" class="stock-chart-row">
            <div class="stock-product-name">
              <span>{{ item.name }}</span>
              <strong v-if="item.lowStock">Stok minimum</strong>
            </div>
            <div class="stock-bar-list">
              <div class="stock-bar-line">
                <span class="stock-bar-label">Penuh</span>
                <div class="stock-bar-track">
                  <div class="stock-bar full" :style="{ width: `${stockBarWidth(item.full)}%` }"></div>
                </div>
                <strong>{{ item.full }}</strong>
              </div>
              <div class="stock-bar-line">
                <span class="stock-bar-label">Alokasi</span>
                <div class="stock-bar-track">
                  <div class="stock-bar reserved" :style="{ width: `${stockBarWidth(item.reserved)}%` }"></div>
                </div>
                <strong>{{ item.reserved }}</strong>
              </div>
              <div class="stock-bar-line">
                <span class="stock-bar-label">Tersedia</span>
                <div class="stock-bar-track">
                  <div class="stock-bar available" :style="{ width: `${stockBarWidth(item.available)}%` }"></div>
                </div>
                <strong>{{ item.available }}</strong>
              </div>
            </div>
          </div>
        </div>
      </BaseCard>
    </div>

    <!-- Quick Actions Banner -->
    <BaseCard title="Aksi Cepat Operasional" subtitle="Jalan pintas ke alur tugas penting pangkalan" class="mb-6">
      <div class="flex flex-wrap gap-3">
        <BaseButton variant="primary" size="sm" @click="navigateTo('/admin/inventory/receipts')">
          <AppIcon name="truck" /> Catat Pasokan Agen
        </BaseButton>
        <BaseButton variant="secondary" size="sm" @click="navigateTo('/admin/users/pending')">
          <AppIcon name="clock" /> Persetujuan Pengecer
        </BaseButton>
        <BaseButton variant="secondary" size="sm" @click="navigateTo('/admin/inventory/adjustments')">
          <AppIcon name="settings" /> Koreksi Stok Fisik
        </BaseButton>
        <BaseButton variant="secondary" size="sm" @click="navigateTo('/admin/products')">
          <AppIcon name="tag" /> Kelola Produk &amp; Harga
        </BaseButton>
      </div>
    </BaseCard>

    <!-- Table Preview: Pesanan Terbaru -->
    <BaseCard title="Pesanan Terbaru Membutuhkan Tindakan" subtitle="Daftar pengajuan pesanan masuk dari pengecer mitra">
      <BaseTable>
        <template #head>
          <tr>
            <th>Nomor Order</th>
            <th>Pengecer</th>
            <th>Waktu Pengajuan</th>
            <th class="text-right">Total Nota</th>
            <th>Status</th>
            <th class="text-right">Aksi</th>
          </tr>
        </template>

        <tr v-for="ord in orders" :key="ord.id">
          <td><strong class="order-num">{{ ord.number }}</strong></td>
          <td>
            <div class="biz-name">{{ ord.business_name }}</div>
            <small class="text-muted">{{ ord.retailer_name }}</small>
          </td>
          <td>{{ formatDateTime(ord.created_at) }}</td>
          <td class="text-right font-bold price-text">{{ formatRupiah(ord.total) }}</td>
          <td><StatusBadge :status="ord.status" /></td>
          <td class="text-right">
            <BaseButton
              v-if="ord.status === 'MENUNGGU_KONFIRMASI'"
              variant="primary"
              size="sm"
              @click="navigateTo(`/admin/orders/${ord.id}`)"
            >
              Proses Order
            </BaseButton>
            <BaseButton
              v-else
              variant="secondary"
              size="sm"
              @click="navigateTo(`/admin/orders/${ord.id}`)"
            >
              Rincian
            </BaseButton>
          </td>
        </tr>
      </BaseTable>
    </BaseCard>
  </div>
</template>

<style scoped>
.page-top-bar {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: var(--space-4);
  margin-bottom: var(--space-6);
}

.page-badge-wrap {
  margin-bottom: 6px;
}

.page-heading {
  font-size: var(--font-size-2xl);
  font-weight: 800;
  color: #09090B;
  letter-spacing: -0.02em;
}

.page-subheading {
  font-size: var(--font-size-sm);
  color: var(--color-text-muted);
  margin-top: 2px;
}

.top-actions {
  display: flex;
  align-items: center;
  gap: var(--space-2);
}

/* Alert banner */
.alert-banner {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  padding: 12px 16px;
  background-color: #FEF3C7;
  border: 1px solid #FDE68A;
  border-radius: var(--radius-lg);
  margin-bottom: var(--space-6);
  font-size: var(--font-size-sm);
  color: #92400E;
}

.alert-icon-box {
  font-size: 20px;
  flex-shrink: 0;
}

.alert-content {
  flex: 1 1 auto;
}

.alert-link {
  font-weight: 700;
  color: #B45309;
  text-decoration: underline;
  white-space: nowrap;
}

.analytics-grid {
  display: grid;
  grid-template-columns: 1fr;
  gap: var(--space-4);
}

.chart-card-header {
  min-width: 0;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-3);
  width: 100%;
}

.chart-eyebrow {
  display: block;
  font-size: 10.5px;
  font-weight: 800;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  color: var(--color-text-subtle);
  margin-bottom: 2px;
}

.chart-title {
  font-size: 16px;
  font-weight: 800;
  color: #09090B;
  line-height: 1.25;
}

.range-toggle {
  display: inline-flex;
  padding: 3px;
  border-radius: 9px;
  background: var(--color-surface-subtle);
  border: 1px solid var(--color-border);
  flex-shrink: 0;
}

.range-toggle button {
  border: 0;
  background: transparent;
  border-radius: 7px;
  color: var(--color-text-muted);
  font-size: 11px;
  font-weight: 700;
  padding: 6px 8px;
  cursor: pointer;
}

.range-toggle button.active {
  background: var(--color-surface);
  color: var(--color-primary-700);
  box-shadow: var(--shadow-xs);
}

.chart-link {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  color: var(--color-primary-700);
  font-size: 11.5px;
  font-weight: 700;
  text-decoration: none;
  white-space: nowrap;
}

.chart-state {
  min-height: 260px;
  display: grid;
  place-items: center;
  color: var(--color-text-muted);
  font-size: var(--font-size-sm);
  text-align: center;
}

.chart-error {
  color: var(--color-danger);
}

.sales-chart {
  height: 280px;
  display: grid;
  grid-template-columns: 54px minmax(0, 1fr);
  gap: 10px;
  padding-top: 8px;
}

.sales-chart-scale {
  height: 236px;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  align-items: flex-end;
  color: var(--color-text-subtle);
  font-size: 9.5px;
  padding-bottom: 2px;
}

.sales-chart-bars {
  height: 260px;
  display: grid;
  grid-auto-flow: column;
  grid-auto-columns: minmax(26px, 1fr);
  align-items: end;
  gap: 6px;
  border-bottom: 1px solid var(--color-border);
  background-image: linear-gradient(to bottom, transparent 24%, rgba(228, 228, 231, 0.7) 25%, transparent 25.5%, transparent 49%, rgba(228, 228, 231, 0.7) 50%, transparent 50.5%, transparent 74%, rgba(228, 228, 231, 0.7) 75%, transparent 75.5%);
}

.sales-bar-column {
  height: 260px;
  min-width: 0;
  display: grid;
  grid-template-rows: 236px 24px;
  align-items: end;
  text-align: center;
  position: relative;
}

.sales-bar-track {
  height: 236px;
  display: flex;
  align-items: flex-end;
  justify-content: center;
}

.sales-bar {
  width: min(32px, 72%);
  min-height: 3px;
  border-radius: 6px 6px 2px 2px;
  background: linear-gradient(180deg, var(--color-primary-500), var(--color-primary-700));
  position: relative;
  transition: height 280ms ease;
  box-shadow: 0 4px 10px rgba(5, 150, 105, 0.12);
}

.sales-bar.is-zero {
  background: #E4E4E7;
  box-shadow: none;
}

.sales-bar-tooltip {
  display: none;
  position: absolute;
  z-index: 3;
  bottom: calc(100% + 6px);
  left: 50%;
  transform: translateX(-50%);
  width: max-content;
  max-width: 90px;
  padding: 4px 6px;
  border-radius: 6px;
  background: #18181B;
  color: #FFFFFF;
  font-size: 9px;
  font-weight: 700;
  pointer-events: none;
}

.sales-bar:hover .sales-bar-tooltip {
  display: block;
}

.sales-bar-label {
  overflow: hidden;
  color: var(--color-text-subtle);
  font-size: 9px;
  line-height: 24px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.stock-legend {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  margin-top: 8px;
  color: var(--color-text-subtle);
  font-size: 10px;
}

.stock-legend span {
  display: inline-flex;
  align-items: center;
  gap: 4px;
}

.legend-dot {
  width: 7px;
  height: 7px;
  border-radius: 999px;
}

.legend-dot.full,
.stock-bar.full {
  background: #64748B;
}

.legend-dot.reserved,
.stock-bar.reserved {
  background: #F59E0B;
}

.legend-dot.available,
.stock-bar.available {
  background: #10B981;
}

.stock-chart {
  display: grid;
  gap: 14px;
  min-height: 260px;
  align-content: start;
}

.stock-chart-row {
  display: grid;
  gap: 6px;
}

.stock-product-name {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  font-size: 11.5px;
  font-weight: 700;
  color: #27272A;
}

.stock-product-name strong {
  color: #B45309;
  font-size: 9px;
  white-space: nowrap;
}

.stock-bar-list {
  display: grid;
  gap: 4px;
}

.stock-bar-line {
  display: grid;
  grid-template-columns: 54px minmax(40px, 1fr) 38px;
  align-items: center;
  gap: 6px;
}

.stock-bar-label {
  color: var(--color-text-subtle);
  font-size: 9.5px;
}

.stock-bar-line strong {
  text-align: right;
  color: #3F3F46;
  font-size: 10px;
}

.stock-bar-track {
  height: 7px;
  border-radius: 999px;
  background: #F4F4F5;
  overflow: hidden;
}

.stock-bar {
  height: 100%;
  min-width: 2px;
  border-radius: 999px;
  transition: width 280ms ease;
}

.order-num {
  font-family: var(--font-mono);
  color: #059669;
}

.biz-name {
  font-weight: 600;
  color: #09090B;
}

.price-text {
  color: #09090B;
}
</style>

