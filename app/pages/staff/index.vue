<script setup lang="ts">

definePageMeta({
  layout: 'staff'
})

const { api } = useApi()
const allOrders = ref<any[]>([])
onMounted(async () => { allOrders.value = (await api<{ items: any[] }>('/orders?limit=100')).items })

// Filter pesanan yang butuh tindakan operasional
const pendingOrders = computed(() => allOrders.value.filter(o => o.status === 'MENUNGGU_KONFIRMASI' || o.status === 'DIKONFIRMASI'))
</script>

<template>
  <div class="staff-home">
    <div class="page-header">
      <div class="page-header-copy">
        <span class="page-eyebrow">Operasional Pangkalan</span>
        <h1 class="page-title">Dashboard Operasional Harian</h1>
        <p class="page-description">Tugas harian pencatatan pesanan, penerimaan pasokan, dan serah-terima fisik.</p>
      </div>
      <div class="page-actions">
        <BaseButton variant="secondary" size="sm" @click="navigateTo('/preview-components')">
          Galeri Komponen
        </BaseButton>
      </div>
    </div>

    <div class="notice notice-info">
      <AppIcon name="info" size="16" />
      <p>
        <strong>Hak akses karyawan.</strong>
        Anda dapat memproses pesanan masuk, mencatat pasokan agen, dan membuat penjualan langsung.
        Pengaturan harga, akun, koreksi stok, dan laporan keuangan agregat hanya dapat diakses Admin.
      </p>
    </div>

    <div class="task-grid">
      <button type="button" class="task-card" @click="navigateTo('/staff/orders')">
        <span class="task-icon"><AppIcon name="inbox" size="18" /></span>
        <span class="task-title">Pesanan Masuk</span>
        <span class="task-desc">Konfirmasi atau selesaikan serah-terima pesanan pengecer.</span>
        <span class="task-action">Buka antrean <AppIcon name="arrow-right" size="13" /></span>
      </button>

      <button type="button" class="task-card" @click="navigateTo('/staff/inventory/receipts')">
        <span class="task-icon"><AppIcon name="truck" size="18" /></span>
        <span class="task-title">Catat Pasokan Agen</span>
        <span class="task-desc">Catat tabung isi masuk dan tabung kosong yang dikembalikan ke agen.</span>
        <span class="task-action">Input pasokan <AppIcon name="arrow-right" size="13" /></span>
      </button>

      <button type="button" class="task-card" @click="navigateTo('/staff/payments')">
        <span class="task-icon"><AppIcon name="wallet" size="18" /></span>
        <span class="task-title">Pencatatan Bon</span>
        <span class="task-desc">Cari nomor transaksi atau nama pengecer untuk mencatat pelunasan.</span>
        <span class="task-action">Cari tagihan <AppIcon name="arrow-right" size="13" /></span>
      </button>

      <button type="button" class="task-card" @click="navigateTo('/staff/sales/direct')">
        <span class="task-icon"><AppIcon name="cart" size="18" /></span>
        <span class="task-title">Penjualan Langsung</span>
        <span class="task-desc">Catat penjualan tunai tanpa akun pengecer dan terima tabung kosong aktual.</span>
        <span class="task-action">Catat penjualan <AppIcon name="arrow-right" size="13" /></span>
      </button>
    </div>

    <BaseCard
      title="Antrean Pesanan Aktif"
      subtitle="Order yang membutuhkan konfirmasi atau serah-terima fisik"
    >
      <BaseTable>
        <template #head>
          <tr>
            <th>Nomor Order</th>
            <th>Pengecer</th>
            <th>Waktu</th>
            <th class="text-right">Total</th>
            <th>Status</th>
            <th class="text-right">Aksi</th>
          </tr>
        </template>

        <tr v-for="ord in pendingOrders" :key="ord.id">
          <td><strong>{{ ord.number }}</strong></td>
          <td>
            <div>{{ ord.business_name }}</div>
            <small class="text-muted">{{ ord.retailer_name }}</small>
          </td>
          <td>{{ formatDateTime(ord.created_at) }}</td>
          <td class="text-right font-semibold">{{ formatRupiah(ord.total) }}</td>
          <td><StatusBadge :status="ord.status" /></td>
          <td class="text-right">
            <BaseButton
              v-if="ord.status === 'MENUNGGU_KONFIRMASI'"
              variant="primary"
              size="sm"
              @click="navigateTo(`/staff/orders/${ord.id}`)"
            >
              Konfirmasi
            </BaseButton>
            <BaseButton
              v-else
              variant="secondary"
              size="sm"
              @click="navigateTo(`/staff/orders/${ord.id}`)"
            >
              Serah-Terima
            </BaseButton>
          </td>
        </tr>
      </BaseTable>
    </BaseCard>
  </div>
</template>

<style scoped>
.task-grid {
  display: grid;
  grid-template-columns: repeat(1, minmax(0, 1fr));
  gap: var(--space-4);
  margin: var(--space-5) 0;
}

@media (min-width: 768px) {
  .task-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}

@media (min-width: 1200px) {
  .task-grid { grid-template-columns: repeat(4, minmax(0, 1fr)); }
}

.task-card {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 6px;
  text-align: left;
  padding: var(--space-5);
  background-color: var(--color-surface);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-xs);
  transition: border-color var(--transition-fast), box-shadow var(--transition-fast);
}

.task-card:hover {
  border-color: var(--color-primary-200);
  box-shadow: var(--shadow-sm);
}

.task-icon {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 36px;
  height: 36px;
  border-radius: var(--radius-md);
  background-color: var(--color-primary-50);
  color: var(--color-primary-700);
  margin-bottom: var(--space-2);
}

.task-title {
  font-size: var(--font-size-md);
  font-weight: 700;
  color: var(--color-text);
}

.task-desc {
  font-size: var(--font-size-xs);
  line-height: var(--line-height-normal);
  color: var(--color-text-muted);
  flex: 1 1 auto;
}

.task-action {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  margin-top: var(--space-2);
  font-size: var(--font-size-xs);
  font-weight: 700;
  color: var(--color-primary-700);
}
</style>
