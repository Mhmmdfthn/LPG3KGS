<script setup lang="ts">
import { formatRupiah, formatDateTime } from '~/composables/useFormatters'
import type { PaymentMethod, Sale } from '~/types/sales'

interface Props {
  saleId: string
  role: 'admin' | 'staff'
}

const props = defineProps<Props>()

const basePath = computed(() => (props.role === 'admin' ? '/admin/receivables' : '/staff/payments'))
const { fetchReceivableDetail, recordSalePayment } = useSalesPayments()
const { showSuccess, showError } = useNotification()

const sale = ref<Sale | null>(null)
const loading = ref(true)
const errorMessage = ref('')

const isModalOpen = ref(false)
const isSubmitting = ref(false)
const formError = ref('')
let idempotencyKey = ''

const form = reactive({
  amount: 0 as number | '',
  method: 'TUNAI',
  paidAt: '',
  note: ''
})

const balance = computed(() => Number(sale.value?.balance ?? 0))
const paid = computed(() => Number(sale.value?.paid ?? 0))
const total = computed(() => Number(sale.value?.total ?? 0))
const estimatedBalance = computed(() => Math.max(0, balance.value - (Number(form.amount) || 0)))

const payments = computed(() => {
  const list = sale.value?.payments ? [...sale.value.payments] : []
  return list.reverse()
})

const paymentMethodOptions = [
  { value: 'TUNAI', label: 'Uang Tunai' },
  { value: 'TRANSFER', label: 'Transfer Bank' },
  { value: 'LAINNYA', label: 'Lainnya (QRIS/E-Wallet)' }
]

function methodLabel(method?: string): string {
  return { TUNAI: 'Tunai', TRANSFER: 'Transfer', LAINNYA: 'Lainnya' }[method || ''] || method || '-'
}

function deliveryLabel(method?: string | null): string {
  if (!method) return 'Penjualan langsung / tanpa order'
  return method === 'DELIVERY' ? 'Diantar pangkalan' : 'Ambil sendiri di pangkalan'
}

async function load() {
  loading.value = true
  errorMessage.value = ''
  try {
    sale.value = await fetchReceivableDetail(props.saleId)
    form.amount = balance.value
  } catch (error: unknown) {
    sale.value = null
    errorMessage.value = error instanceof Error ? error.message : 'Gagal memuat detail tagihan.'
  } finally {
    loading.value = false
  }
}

function openPaymentModal() {
  if (!sale.value || balance.value <= 0) return
  if (!validateForm()) return
  idempotencyKey = ''
  isModalOpen.value = true
}

// Perubahan data membatalkan kunci idempotensi lama agar payload berbeda tidak
// ditolak backend, sementara retry payload yang sama tetap memakai kunci yang sama.
watch(
  () => [form.amount, form.method, form.paidAt, form.note],
  () => {
    if (!isSubmitting.value) {
      idempotencyKey = ''
      formError.value = ''
    }
  }
)

function validateForm(): boolean {
  const amount = Number(form.amount)
  if (!Number.isSafeInteger(amount) || amount <= 0) {
    formError.value = 'Nominal pembayaran harus bilangan bulat lebih dari Rp0.'
    return false
  }
  if (amount > balance.value) {
    formError.value = `Nominal pembayaran melebihi sisa tagihan ${formatRupiah(balance.value)}.`
    return false
  }
  if (form.paidAt) {
    const paidAt = new Date(form.paidAt)
    if (isNaN(paidAt.getTime())) {
      formError.value = 'Tanggal pembayaran tidak valid.'
      return false
    }
    if (paidAt.getTime() > Date.now()) {
      formError.value = 'Tanggal pembayaran tidak boleh di masa depan.'
      return false
    }
    if (sale.value?.created_at && paidAt.getTime() < new Date(sale.value.created_at).getTime()) {
      formError.value = 'Tanggal pembayaran tidak boleh sebelum tanggal transaksi.'
      return false
    }
  }
  formError.value = ''
  return true
}

async function handleSubmit() {
  if (!sale.value || !validateForm()) return
  if (!idempotencyKey) idempotencyKey = crypto.randomUUID()
  isSubmitting.value = true
  try {
    const result = await recordSalePayment(
      sale.value.id,
      {
        amount: Number(form.amount),
        method: form.method as PaymentMethod,
        note: form.note.trim() || undefined,
        paid_at: form.paidAt ? new Date(form.paidAt).toISOString() : undefined
      },
      idempotencyKey
    )
    sale.value = result.sale
    isModalOpen.value = false
    idempotencyKey = ''
    form.amount = Number(result.sale.balance ?? 0)
    form.paidAt = ''
    form.note = ''
    showSuccess(
      `Pembayaran ${result.payment.number} berhasil dicatat. Status transaksi: ${result.sale.payment_status === 'LUNAS' ? 'Lunas' : 'Dibayar sebagian'}.`,
      'Pembayaran Tercatat'
    )
  } catch (error: unknown) {
    showError(error instanceof Error ? error.message : 'Gagal mencatat pembayaran.')
  } finally {
    isSubmitting.value = false
  }
}

watch(() => props.saleId, load, { immediate: true })
</script>

<template>
  <div class="receivable-detail-page">
    <div class="nav-back-row">
      <NuxtLink :to="basePath" class="back-link">
        <AppIcon name="arrow-left" /> Kembali ke {{ role === 'admin' ? 'Daftar Piutang' : 'Pencatatan Bon' }}
      </NuxtLink>
    </div>

    <LoadingSkeleton v-if="loading" :count="6" />

    <ErrorState
      v-else-if="errorMessage || !sale"
      title="Tagihan Tidak Dapat Dimuat"
      :description="errorMessage || 'Transaksi tidak ditemukan atau bukan milik pengecer yang dapat Anda akses.'"
      @retry="load"
    />

    <template v-else>
      <div class="header-card">
        <div class="header-top">
          <div>
            <span class="eyebrow">BUKTI PENJUALAN & TAGIHAN</span>
            <h1 class="sale-title">{{ sale.number }}</h1>
            <p class="sale-date">Dibuat {{ formatDateTime(sale.created_at) }}</p>
          </div>
          <StatusBadge :status="sale.payment_status" size="md" />
        </div>

        <div class="header-meta">
          <div class="meta-item">
            <span class="meta-label">Pengecer</span>
            <strong>{{ sale.retailer_name || 'Penjualan langsung' }}</strong>
            <small v-if="sale.business_name">{{ sale.business_name }}</small>
          </div>
          <div class="meta-item">
            <span class="meta-label">Order Terkait</span>
            <strong>{{ sale.order_number || '-' }}</strong>
            <small>{{ deliveryLabel(sale.delivery_method) }}</small>
          </div>
          <div class="meta-item">
            <span class="meta-label">Jenis Pembayaran</span>
            <strong>{{ sale.payment_type === 'BON' ? 'Bon / Bertahap' : 'Tunai' }}</strong>
            <small>{{ sale.source === 'DIRECT' ? 'Penjualan langsung' : 'Dari pesanan' }}</small>
          </div>
        </div>
      </div>

      <div class="detail-layout">
        <div class="detail-main">
          <div class="summary-card">
            <h2 class="card-title">Ringkasan Saldo</h2>
            <div class="summary-grid">
              <div class="summary-cell">
                <span class="s-label">Total Transaksi</span>
                <strong class="s-value">{{ formatRupiah(total) }}</strong>
              </div>
              <div class="summary-cell">
                <span class="s-label">Sudah Dibayar</span>
                <strong class="s-value text-success">{{ formatRupiah(paid) }}</strong>
              </div>
              <div class="summary-cell highlight">
                <span class="s-label">Sisa Piutang</span>
                <strong class="s-value" :class="balance > 0 ? 'text-danger' : 'text-success'">
                  {{ formatRupiah(balance) }}
                </strong>
              </div>
            </div>
            <p class="summary-note">
              <AppIcon name="info" size="14" />
              Sisa piutang dihitung backend dari total transaksi dikurangi pembayaran yang berhasil dicatat.
            </p>
          </div>

          <div class="section-card">
            <h2 class="card-title">Rincian Tabung</h2>

            <div class="table-wrap hide-mobile">
              <table class="items-table">
                <thead>
                  <tr>
                    <th>Produk</th>
                    <th class="text-center">Keluar (Penuh)</th>
                    <th class="text-center">Kosong Diterima</th>
                    <th class="text-right">Harga Satuan</th>
                    <th class="text-right">Subtotal</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-for="item in sale.items" :key="item.product_id">
                    <td><strong>{{ item.product_name }}</strong></td>
                    <td class="text-center">{{ item.quantity }} tabung</td>
                    <td class="text-center">{{ item.empty_returned }} tabung</td>
                    <td class="text-right">{{ formatRupiah(item.unit_price) }}</td>
                    <td class="text-right font-bold">{{ formatRupiah(item.subtotal) }}</td>
                  </tr>
                </tbody>
              </table>
            </div>

            <div class="mobile-items hide-desktop">
              <div v-for="item in sale.items" :key="item.product_id" class="m-item">
                <strong class="m-item-name">{{ item.product_name }}</strong>
                <div class="m-kv"><span>Tabung penuh keluar</span><strong>{{ item.quantity }} tabung</strong></div>
                <div class="m-kv"><span>Tabung kosong diterima</span><strong>{{ item.empty_returned }} tabung</strong></div>
                <div class="m-kv"><span>Harga satuan</span><span>{{ formatRupiah(item.unit_price) }}</span></div>
                <div class="m-kv"><span>Subtotal</span><strong class="text-primary">{{ formatRupiah(item.subtotal) }}</strong></div>
              </div>
            </div>
          </div>

          <div class="section-card">
            <div class="card-head-row">
              <h2 class="card-title">Riwayat Pembayaran Tercatat</h2>
              <span class="history-count">{{ payments.length }} pembayaran</span>
            </div>

            <EmptyState
              v-if="payments.length === 0"
              title="Belum Ada Pembayaran"
              description="Transaksi ini belum memiliki pembayaran yang tercatat di backend."
              icon="wallet"
            />

            <ul v-else class="payment-list">
              <li v-for="payment in payments" :key="payment.id" class="payment-row">
                <div class="payment-icon"><AppIcon name="receipt" size="16" /></div>
                <div class="payment-main">
                  <strong>{{ payment.number }}</strong>
                  <span class="payment-meta">{{ methodLabel(payment.method) }} · {{ formatDateTime(payment.paid_at) }}</span>
                  <span v-if="payment.note" class="payment-note">{{ payment.note }}</span>
                </div>
                <strong class="payment-amount text-success">+ {{ formatRupiah(payment.amount) }}</strong>
              </li>
            </ul>
          </div>
        </div>

        <aside class="detail-side">
          <div class="action-card">
            <h3 class="action-title">Catat Pembayaran</h3>

            <div v-if="balance > 0" class="payment-form">
              <div class="balance-display">
                <span>Sisa tagihan saat ini</span>
                <strong class="text-danger">{{ formatRupiah(balance) }}</strong>
              </div>

              <BaseInput
                v-model="form.amount"
                type="number"
                label="Nominal Pembayaran (Rp)"
                :helper-text="`Maksimal ${formatRupiah(balance)}`"
                :error-text="formError && formError.includes('Nominal') ? formError : undefined"
              />

              <div class="quick-actions">
                <BaseButton variant="secondary" size="sm" @click="form.amount = balance">
                  Lunasi Penuh
                </BaseButton>
              </div>

              <BaseSelect v-model="form.method" label="Metode Pembayaran" :options="paymentMethodOptions" />

              <BaseInput
                v-model="form.paidAt"
                type="datetime-local"
                label="Tanggal Bayar (opsional)"
                helper-text="Kosongkan untuk memakai waktu sekarang."
              />

              <BaseTextarea
                v-model="form.note"
                label="Catatan (opsional)"
                :rows="2"
                placeholder="Contoh: Pelunasan bon diserahkan tunai ke kasir."
              />

              <div class="estimate-box">
                <div class="est-row">
                  <span>Saldo sebelum</span>
                  <strong>{{ formatRupiah(balance) }}</strong>
                </div>
                <div class="est-row">
                  <span>Nominal bayar</span>
                  <strong class="text-success">{{ formatRupiah(Number(form.amount) || 0) }}</strong>
                </div>
                <div class="est-row est-total">
                  <span>Perkiraan saldo setelah</span>
                  <strong :class="estimatedBalance > 0 ? 'text-danger' : 'text-success'">
                    {{ formatRupiah(estimatedBalance) }}
                  </strong>
                </div>
              </div>

              <p v-if="formError" class="form-error">{{ formError }}</p>

              <BaseButton variant="primary" size="lg" block @click="openPaymentModal">
                <AppIcon name="wallet" /> Catat Pembayaran
              </BaseButton>
            </div>

            <div v-else class="paid-off-box">
              <span class="paid-icon"><AppIcon name="check-circle" size="28" /></span>
              <strong>Tagihan Lunas</strong>
              <p>Seluruh pembayaran telah tercatat dan saldo piutang transaksi ini nol.</p>
            </div>

            <NuxtLink v-if="sale.order_id" :to="role === 'admin' ? `/admin/orders/${sale.order_id}` : `/staff/orders/${sale.order_id}`">
              <BaseButton variant="ghost" size="sm" block>
                <AppIcon name="package" /> Lihat Order Terkait
              </BaseButton>
            </NuxtLink>
          </div>

          <div class="info-card">
            <h3 class="action-title">Pengingat</h3>
            <ul class="reminder-list">
              <li>Pembayaran hanya sah setelah backend mengonfirmasi saldo terbaru.</li>
              <li>Nominal tidak boleh melebihi sisa tagihan.</li>
              <li>Jangan mengirim ulang jika koneksi terputus sebelum memeriksa riwayat.</li>
            </ul>
          </div>
        </aside>
      </div>
    </template>

    <!-- Modal konfirmasi pembayaran -->
    <BaseModal
      :is-open="isModalOpen"
      title="Konfirmasi Pencatatan Pembayaran"
      size="md"
      :closable="!isSubmitting"
      @close="isModalOpen = false"
    >
      <template #body>
        <div v-if="sale" class="modal-body">
          <p class="modal-intro">
            Periksa ringkasan berikut sebelum mencatat pembayaran untuk transaksi
            <strong>{{ sale.number }}</strong>.
          </p>

          <div class="review-box">
            <div class="review-row">
              <span>Pengecer</span>
              <strong>{{ sale.retailer_name || '-' }}</strong>
            </div>
            <div class="review-row">
              <span>Saldo sebelum</span>
              <strong>{{ formatRupiah(balance) }}</strong>
            </div>
            <div class="review-row">
              <span>Nominal pembayaran</span>
              <strong class="text-success">{{ formatRupiah(Number(form.amount) || 0) }}</strong>
            </div>
            <div class="review-row">
              <span>Metode</span>
              <strong>{{ methodLabel(form.method) }}</strong>
            </div>
            <div class="review-row">
              <span>Tanggal bayar</span>
              <strong>{{ form.paidAt ? formatDateTime(new Date(form.paidAt).toISOString()) : 'Waktu sekarang' }}</strong>
            </div>
            <div class="review-row total-row">
              <span>Perkiraan saldo setelah</span>
              <strong :class="estimatedBalance > 0 ? 'text-danger' : 'text-success'">
                {{ formatRupiah(estimatedBalance) }}
              </strong>
            </div>
          </div>

          <p class="modal-note">
            <AppIcon name="info" size="14" />
            Setelah backend mengonfirmasi, nomor pembayaran dan status tagihan akan diperbarui.
            Klik ganda dicegah, dan permintaan ulang memakai kunci idempotensi yang sama.
          </p>
        </div>
      </template>

      <template #footer>
        <BaseButton variant="secondary" :disabled="isSubmitting" @click="isModalOpen = false">
          Batal
        </BaseButton>
        <BaseButton variant="primary" :loading="isSubmitting" @click="handleSubmit">
          <AppIcon name="check" /> Ya, Catat Pembayaran
        </BaseButton>
      </template>
    </BaseModal>
  </div>
</template>

<style scoped>
.receivable-detail-page {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
}

.nav-back-row {
  margin-bottom: var(--space-1);
}

.back-link {
  font-size: var(--font-size-sm);
  color: var(--color-primary-700);
  font-weight: 600;
  text-decoration: none;
}

.back-link:hover {
  text-decoration: underline;
}

.header-card,
.summary-card,
.section-card,
.action-card,
.info-card {
  background-color: var(--color-surface);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
  padding: var(--space-5);
  box-shadow: var(--shadow-xs);
}

.header-card {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
}

.header-top {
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

.sale-title {
  margin: 2px 0 0;
  font-size: var(--font-size-2xl);
  font-weight: 800;
  letter-spacing: -0.02em;
  color: var(--color-text);
}

.sale-date {
  margin: 2px 0 0;
  font-size: var(--font-size-xs);
  color: var(--color-text-muted);
}

.header-meta {
  display: grid;
  grid-template-columns: 1fr;
  gap: var(--space-3);
  padding-top: var(--space-3);
  border-top: 1px solid var(--color-border);
}

@media (min-width: 768px) {
  .header-meta {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
}

.meta-item {
  display: flex;
  flex-direction: column;
  gap: 2px;
  font-size: var(--font-size-sm);
}

.meta-label {
  font-size: 11px;
  color: var(--color-text-muted);
  text-transform: uppercase;
  letter-spacing: 0.04em;
}

.meta-item small {
  font-size: 11px;
  color: var(--color-text-muted);
}

.detail-layout {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
}

@media (min-width: 960px) {
  .detail-layout {
    flex-direction: row;
    align-items: flex-start;
  }
}

.detail-main {
  flex: 1 1 0;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
}

.detail-side {
  width: 100%;
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
}

@media (min-width: 960px) {
  .detail-side {
    width: 340px;
    flex-shrink: 0;
  }
}

.card-title {
  margin: 0 0 var(--space-3);
  font-size: var(--font-size-md);
  font-weight: 700;
  color: var(--color-text);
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
  padding: var(--space-3);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  background-color: var(--color-surface-subtle);
  display: flex;
  flex-direction: column;
  gap: 3px;
}

.summary-cell.highlight {
  background-color: #fffbeb;
  border-color: #fde68a;
}

.s-label {
  font-size: 11px;
  color: var(--color-text-muted);
}

.s-value {
  font-size: var(--font-size-lg);
  font-weight: 800;
}

.summary-note {
  display: flex;
  align-items: flex-start;
  gap: 6px;
  margin: var(--space-3) 0 0;
  font-size: 11px;
  color: var(--color-text-muted);
  line-height: 1.5;
}

.table-wrap {
  overflow-x: auto;
}

.items-table {
  width: 100%;
  border-collapse: collapse;
  font-size: var(--font-size-sm);
}

.items-table th {
  padding: var(--space-2) var(--space-3);
  background-color: var(--color-surface-subtle);
  border-bottom: 1px solid var(--color-border);
  font-size: var(--font-size-xs);
  text-transform: uppercase;
  letter-spacing: 0.04em;
  color: var(--color-text-muted);
}

.items-table td {
  padding: var(--space-3);
  border-bottom: 1px solid var(--color-border);
}

.mobile-items {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
}

.m-item {
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  padding: var(--space-3);
  display: flex;
  flex-direction: column;
  gap: 4px;
  font-size: var(--font-size-xs);
}

.m-item-name {
  font-size: var(--font-size-sm);
  margin-bottom: 2px;
}

.m-kv {
  display: flex;
  justify-content: space-between;
  gap: var(--space-2);
  color: var(--color-text-muted);
}

.card-head-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-2);
}

.card-head-row .card-title {
  margin-bottom: 0;
}

.history-count {
  font-size: 11px;
  color: var(--color-text-muted);
  background-color: var(--color-surface-subtle);
  border-radius: var(--radius-full);
  padding: 2px 8px;
}

.payment-list {
  list-style: none;
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
  margin-top: var(--space-3);
}

.payment-row {
  display: flex;
  align-items: flex-start;
  gap: var(--space-3);
  padding: var(--space-3);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  background-color: var(--color-surface-subtle);
}

.payment-icon {
  width: 30px;
  height: 30px;
  border-radius: var(--radius-full);
  background-color: var(--color-success-bg);
  color: var(--color-success);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.payment-main {
  flex: 1 1 auto;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 1px;
  font-size: var(--font-size-xs);
}

.payment-meta {
  color: var(--color-text-muted);
}

.payment-note {
  color: var(--color-text-subtle);
  font-style: italic;
}

.payment-amount {
  font-size: var(--font-size-sm);
  white-space: nowrap;
}

.action-title {
  margin: 0 0 var(--space-3);
  padding-bottom: var(--space-2);
  border-bottom: 1px solid var(--color-border);
  font-size: var(--font-size-sm);
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.04em;
}

.payment-form {
  display: flex;
  flex-direction: column;
}

.payment-form :deep(.form-group) {
  margin-bottom: var(--space-3);
}

.balance-display {
  display: flex;
  flex-direction: column;
  gap: 2px;
  padding: var(--space-3);
  border-radius: var(--radius-md);
  background-color: var(--color-danger-bg);
  border: 1px solid var(--color-danger-border);
  margin-bottom: var(--space-3);
  font-size: 11px;
  color: var(--color-text-muted);
}

.balance-display strong {
  font-size: var(--font-size-xl);
}

.quick-actions {
  display: flex;
  gap: var(--space-2);
  margin: calc(-1 * var(--space-2)) 0 var(--space-3);
}

.estimate-box {
  background-color: var(--color-surface-subtle);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  padding: var(--space-3);
  display: flex;
  flex-direction: column;
  gap: 5px;
  font-size: var(--font-size-xs);
  margin-bottom: var(--space-3);
}

.est-row {
  display: flex;
  justify-content: space-between;
  gap: var(--space-2);
  color: var(--color-text-muted);
}

.est-total {
  border-top: 1px dashed var(--color-border);
  padding-top: 5px;
  color: var(--color-text);
}

.form-error {
  margin: 0 0 var(--space-3);
  font-size: var(--font-size-xs);
  color: var(--color-danger);
  font-weight: 600;
}

.paid-off-box {
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  gap: var(--space-2);
  padding: var(--space-4);
  background-color: var(--color-success-bg);
  border: 1px solid var(--color-success-border);
  border-radius: var(--radius-md);
}

.paid-icon {
  color: var(--color-success);
}

.paid-off-box p {
  margin: 0;
  font-size: var(--font-size-xs);
  color: var(--color-text-muted);
  line-height: 1.5;
}

.reminder-list {
  list-style: disc;
  padding-left: 1.2rem;
  margin: 0;
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
  font-size: var(--font-size-xs);
  color: var(--color-text-muted);
  line-height: 1.5;
}

.modal-body {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
}

.modal-intro {
  margin: 0;
  font-size: var(--font-size-sm);
  line-height: 1.5;
}

.review-box {
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  padding: var(--space-3);
  display: flex;
  flex-direction: column;
  gap: 6px;
  font-size: var(--font-size-xs);
  background-color: var(--color-surface-subtle);
}

.review-row {
  display: flex;
  justify-content: space-between;
  gap: var(--space-3);
  color: var(--color-text-muted);
}

.review-row strong {
  color: var(--color-text);
  text-align: right;
}

.review-row.total-row {
  border-top: 1px dashed var(--color-border);
  padding-top: 6px;
  color: var(--color-text);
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

.text-right {
  text-align: right;
}

.text-center {
  text-align: center;
}

.text-muted {
  color: var(--color-text-muted);
}

.text-primary {
  color: var(--color-primary-700);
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
