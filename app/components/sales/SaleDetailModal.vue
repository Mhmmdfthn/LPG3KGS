<script setup lang="ts">
import { formatRupiah, formatDateTime } from '~/composables/useFormatters'
import type { Sale } from '~/types/sales'

interface Props {
  isOpen: boolean
  sale: Sale | null
  loading?: boolean
  error?: string
}

withDefaults(defineProps<Props>(), {
  loading: false,
  error: ''
})

defineEmits<{
  (e: 'close'): void
  (e: 'retry'): void
}>()

function methodLabel(method?: string): string {
  return { TUNAI: 'Tunai', TRANSFER: 'Transfer', LAINNYA: 'Lainnya' }[method || ''] || method || '-'
}

function deliveryLabel(method?: string | null): string {
  if (!method) return 'Penjualan langsung'
  return method === 'DELIVERY' ? 'Diantar pangkalan' : 'Ambil sendiri di pangkalan'
}
</script>

<template>
  <BaseModal :is-open="isOpen" title="Rincian Transaksi" size="lg" @close="$emit('close')">
    <template #body>
      <LoadingSkeleton v-if="loading" :count="5" />

      <div v-else-if="error" class="modal-error">
        <ErrorState title="Gagal Memuat Transaksi" :description="error" @retry="$emit('retry')" />
      </div>

      <div v-else-if="sale" class="sale-detail">
        <div class="detail-head">
          <div>
            <span class="eyebrow">BUKTI PENJUALAN</span>
            <h3 class="sale-number">{{ sale.number }}</h3>
            <p class="sale-date">{{ formatDateTime(sale.created_at) }} · {{ deliveryLabel(sale.delivery_method) }}</p>
          </div>
          <StatusBadge :status="sale.payment_status" size="sm" />
        </div>

        <div class="summary-grid">
          <div class="summary-cell">
            <span>Total Transaksi</span>
            <strong>{{ formatRupiah(sale.total) }}</strong>
          </div>
          <div class="summary-cell">
            <span>Sudah Dibayar</span>
            <strong class="text-success">{{ formatRupiah(sale.paid) }}</strong>
          </div>
          <div class="summary-cell">
            <span>Sisa Tagihan</span>
            <strong :class="Number(sale.balance) > 0 ? 'text-danger' : 'text-success'">
              {{ formatRupiah(sale.balance) }}
            </strong>
          </div>
        </div>

        <div v-if="sale.order_number" class="info-line">
          <span>Order terkait</span>
          <strong>{{ sale.order_number }}</strong>
        </div>
        <div class="info-line">
          <span>Jenis pembayaran</span>
          <strong>{{ sale.payment_type === 'BON' ? 'Bon / bertahap' : 'Tunai' }}</strong>
        </div>

        <div class="section-block">
          <h4>Rincian Tabung</h4>
          <div class="items-table-wrap">
            <table class="items-table">
              <thead>
                <tr>
                  <th>Produk</th>
                  <th class="text-center">Keluar</th>
                  <th class="text-center">Kosong Diterima</th>
                  <th class="text-right">Subtotal</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="item in sale.items" :key="item.product_id">
                  <td>{{ item.product_name }}</td>
                  <td class="text-center">{{ item.quantity }}</td>
                  <td class="text-center">{{ item.empty_returned }}</td>
                  <td class="text-right">{{ formatRupiah(item.subtotal) }}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <div class="section-block">
          <h4>Riwayat Pembayaran</h4>
          <p v-if="!sale.payments || sale.payments.length === 0" class="empty-text">
            Belum ada pembayaran tercatat.
          </p>
          <ul v-else class="payment-list">
            <li v-for="payment in sale.payments" :key="payment.id" class="payment-item">
              <div>
                <strong>{{ payment.number }}</strong>
                <span>{{ methodLabel(payment.method) }} · {{ formatDateTime(payment.paid_at) }}</span>
              </div>
              <strong class="text-success">+ {{ formatRupiah(payment.amount) }}</strong>
            </li>
          </ul>
        </div>

        <p class="modal-note">
          <AppIcon name="info" size="14" />
          Data ini hanya untuk dibaca. Sisa tagihan mengikuti perhitungan backend.
        </p>
      </div>
    </template>

    <template #footer>
      <BaseButton variant="secondary" @click="$emit('close')">Tutup</BaseButton>
    </template>
  </BaseModal>
</template>

<style scoped>
.sale-detail {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
}

.detail-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: var(--space-3);
  flex-wrap: wrap;
}

.eyebrow {
  font-size: 10px;
  font-weight: 800;
  letter-spacing: 0.06em;
  color: var(--color-primary-700);
}

.sale-number {
  margin: 2px 0;
  font-size: var(--font-size-xl);
  font-weight: 800;
}

.sale-date {
  margin: 0;
  font-size: var(--font-size-xs);
  color: var(--color-text-muted);
}

.summary-grid {
  display: grid;
  grid-template-columns: 1fr;
  gap: var(--space-2);
}

@media (min-width: 640px) {
  .summary-grid {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
}

.summary-cell {
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  padding: var(--space-3);
  display: flex;
  flex-direction: column;
  gap: 2px;
  font-size: var(--font-size-xs);
  color: var(--color-text-muted);
  background-color: var(--color-surface-subtle);
}

.summary-cell strong {
  font-size: var(--font-size-md);
  color: var(--color-text);
}

.info-line {
  display: flex;
  justify-content: space-between;
  gap: var(--space-3);
  font-size: var(--font-size-xs);
  padding: 6px 0;
  border-bottom: 1px dashed var(--color-border);
}

.info-line span {
  color: var(--color-text-muted);
}

.section-block h4 {
  margin: 0 0 var(--space-2);
  font-size: var(--font-size-sm);
  font-weight: 700;
}

.items-table-wrap {
  overflow-x: auto;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
}

.items-table {
  width: 100%;
  border-collapse: collapse;
  font-size: var(--font-size-xs);
}

.items-table th {
  padding: var(--space-2) var(--space-3);
  background-color: var(--color-surface-subtle);
  text-align: left;
  border-bottom: 1px solid var(--color-border);
  color: var(--color-text-muted);
}

.items-table td {
  padding: var(--space-2) var(--space-3);
  border-bottom: 1px solid var(--color-border);
}

.items-table tr:last-child td {
  border-bottom: none;
}

.payment-list {
  list-style: none;
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
}

.payment-item {
  display: flex;
  justify-content: space-between;
  gap: var(--space-3);
  align-items: center;
  padding: var(--space-2) var(--space-3);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  background-color: var(--color-surface-subtle);
  font-size: var(--font-size-xs);
}

.payment-item > div {
  display: flex;
  flex-direction: column;
  gap: 1px;
}

.payment-item span {
  color: var(--color-text-muted);
}

.empty-text {
  margin: 0;
  font-size: var(--font-size-xs);
  color: var(--color-text-muted);
}

.modal-note {
  display: flex;
  align-items: flex-start;
  gap: 6px;
  margin: 0;
  font-size: 11px;
  color: var(--color-text-muted);
  line-height: 1.5;
}

.modal-error :deep(.error-state) {
  margin: 0;
}

.text-center {
  text-align: center;
}

.text-right {
  text-align: right;
}

.text-success {
  color: var(--color-success);
}

.text-danger {
  color: var(--color-danger);
}
</style>
