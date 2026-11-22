<script setup lang="ts">
import type { Product } from '~/types/models'

definePageMeta({
  layout: 'admin'
})

const { showSuccess, showInfo } = useNotification()
const { api } = useApi()
const dashboard = ref<any>(null)
const orders = ref<any[]>([])
async function refreshDashboard() {
  dashboard.value = await api('/dashboard')
  const queue = await api<{ items: any[] }>('/orders?limit=8')
  orders.value = queue.items
}
onMounted(() => refreshDashboard())

// Ringkasan KPI dummy sesuai spesifikasi PRD PG-04
const kpiStats = computed(() => [
  {
    title: 'Stok Tersedia Dipesan',
    value: `${dashboard.value?.inventory?.reduce((sum: number, p: Product) => sum + (p.available_qty || 0), 0) ?? 0} tabung`,
    sub: `Total fisik ${dashboard.value?.inventory?.reduce((sum: number, p: Product) => sum + (p.full_qty || 0), 0) ?? 0} - reserved ${dashboard.value?.inventory?.reduce((sum: number, p: Product) => sum + (p.reserved_qty || 0), 0) ?? 0}`,
    icon: 'package',
    variant: 'info'
  },
  {
    title: 'Pesanan Menunggu',
    value: `${dashboard.value?.pending_orders ?? 0} pesanan`,
    sub: 'Memerlukan konfirmasi segera',
    icon: 'clock',
    variant: 'warning'
  },
  {
    title: 'Penjualan Hari Ini',
    value: formatRupiah(Number(dashboard.value?.sales_today || 0)),
    sub: 'Omzet penjualan (Tunai & Bon)',
    icon: 'wallet',
    variant: 'success'
  },
  {
    title: 'Total Piutang Usaha',
    value: formatRupiah(Number(dashboard.value?.total_receivables || 0)),
    sub: 'Saldo bon belum lunas',
    icon: 'file-text',
    variant: 'danger'
  }
])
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

    <!-- KPI Stat Cards -->
    <div class="grid grid-cols-1 sm-grid-cols-2 lg-grid-cols-4 gap-4 mb-6">
      <div v-for="stat in kpiStats" :key="stat.title" class="stat-card" :class="`stat-${stat.variant}`">
        <div class="stat-top">
          <span class="stat-title">{{ stat.title }}</span>
          <div class="stat-icon-box" :class="`icon-${stat.variant}`">
            <AppIcon :name="stat.icon" size="20" />
          </div>
        </div>
        <div class="stat-value">{{ stat.value }}</div>
        <div class="stat-sub">{{ stat.sub }}</div>
      </div>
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

/* Stat Card */
.stat-card {
  background-color: var(--color-surface);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
  padding: var(--space-5);
  box-shadow: var(--shadow-xs);
  display: flex;
  flex-direction: column;
  transition: all var(--transition-fast);
}

.stat-card:hover {
  border-color: var(--color-border-dark);
  box-shadow: var(--shadow-sm);
}

.stat-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: var(--space-3);
}

.stat-title {
  font-size: 11.5px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  color: var(--color-text-muted);
}

.stat-icon-box {
  width: 36px;
  height: 36px;
  border-radius: 10px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 18px;
  flex-shrink: 0;
}

.stat-icon-box.icon-info {
  background-color: var(--color-info-bg);
  color: var(--color-info);
}

.stat-icon-box.icon-warning {
  background-color: #FEF3C7;
}

.stat-icon-box.icon-success {
  background-color: #ECFDF5;
}

.stat-icon-box.icon-danger {
  background-color: #FFF1F2;
}

.stat-value {
  font-size: 26px;
  font-weight: 800;
  color: #09090B;
  letter-spacing: -0.02em;
  line-height: 1.15;
  margin-bottom: 4px;
}

.stat-sub {
  font-size: var(--font-size-xs);
  color: var(--color-text-muted);
  line-height: 1.35;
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

