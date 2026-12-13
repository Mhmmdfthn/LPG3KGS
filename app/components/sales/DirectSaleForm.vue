<script setup lang="ts">
import { formatRupiah, formatDateTime } from '~/composables/useFormatters'
import type { PageResult } from '~/types/models'
import type { PaymentMethod, Sale } from '~/types/sales'

interface StockProduct {
  id: string
  name: string
  size_kg: number | null
  price: number
  available_qty: number
  active: boolean
}

interface SaleLine {
  product_id: string
  product_name: string
  size_kg: number | null
  price: number
  quantity: number
  empty_returned: number
}

const props = defineProps<{ role: 'admin' | 'staff' }>()

const { api } = useApi()
const { createDirectSale } = useSalesPayments()
const { showSuccess, showError } = useNotification()

const products = ref<StockProduct[]>([])
const loadingProducts = ref(true)
const loadError = ref('')

const lines = ref<SaleLine[]>([])
const selectedProductId = ref('')
const selectedQty = ref<number | ''>(1)
const selectedEmpty = ref<number | ''>(0)

const method = ref('TUNAI')
const note = ref('')
const formError = ref('')

const isConfirmOpen = ref(false)
const isSubmitting = ref(false)
const completedSale = ref<Sale | null>(null)
let idempotencyKey = ''

const productOptions = computed(() =>
  products.value.map(product => ({
    value: product.id,
    label: `${product.name} — ${formatRupiah(product.price)} (tersedia ${product.available_qty} ${product.size_kg === null ? 'unit' : 'tabung'})`
  }))
)

const selectedProduct = computed(() => products.value.find(product => product.id === selectedProductId.value))

const total = computed(() =>
  lines.value.reduce((sum, line) => sum + line.price * line.quantity, 0)
)

const totalQuantity = computed(() =>
  lines.value.reduce((sum, line) => sum + line.quantity, 0)
)

const methodOptions = [
  { value: 'TUNAI', label: 'Uang Tunai' },
  { value: 'TRANSFER', label: 'Transfer Bank' },
  { value: 'LAINNYA', label: 'Lainnya (QRIS/E-Wallet)' }
]

const salesListPath = computed(() => (props.role === 'admin' ? '/admin/sales' : null))

function methodLabel(value?: string): string {
  return { TUNAI: 'Tunai', TRANSFER: 'Transfer', LAINNYA: 'Lainnya' }[value || ''] || value || '-'
}

async function loadProducts() {
  loadingProducts.value = true
  loadError.value = ''
  try {
    const result = await api<PageResult<any>>('/inventory?limit=100')
    products.value = result.items
      .map((row: any) => ({
        id: row.id,
        name: row.name,
        size_kg: row.size_kg === null ? null : Number(row.size_kg),
        price: Number(row.price),
        available_qty: Number(row.available_qty),
        active: Boolean(row.active)
      }))
      .filter((product: StockProduct) => product.active && product.available_qty > 0)
  } catch (error: unknown) {
    loadError.value = error instanceof Error ? error.message : 'Gagal memuat stok produk.'
  } finally {
    loadingProducts.value = false
  }
}

function addLine() {
  formError.value = ''
  const product = selectedProduct.value
  if (!product) {
    formError.value = 'Pilih produk terlebih dahulu.'
    return
  }
  const quantity = Number(selectedQty.value)
  const empty = product.size_kg === null ? 0 : Number(selectedEmpty.value)
  if (!Number.isSafeInteger(quantity) || quantity <= 0) {
    formError.value = 'Jumlah barang keluar harus bilangan bulat lebih dari 0.'
    return
  }
  if (!Number.isSafeInteger(empty) || empty < 0) {
    formError.value = 'Jumlah tabung kosong diterima harus bilangan bulat ≥ 0.'
    return
  }
  if (quantity > product.available_qty) {
    formError.value = `Stok tersedia ${product.name} hanya ${product.available_qty} ${product.size_kg === null ? 'unit' : 'tabung'}.`
    return
  }
  if (lines.value.some(line => line.product_id === product.id)) {
    formError.value = 'Produk ini sudah ada pada daftar. Hapus dulu barisnya jika ingin mengubah jumlah.'
    return
  }

  lines.value.push({
    product_id: product.id,
    product_name: product.name,
    size_kg: product.size_kg,
    price: product.price,
    quantity,
    empty_returned: empty
  })
  selectedProductId.value = ''
  selectedQty.value = 1
  selectedEmpty.value = 0
}

function removeLine(index: number) {
  lines.value.splice(index, 1)
}

function openConfirm() {
  formError.value = ''
  if (lines.value.length === 0) {
    formError.value = 'Tambahkan minimal satu produk untuk penjualan langsung.'
    return
  }
  if (total.value <= 0) {
    formError.value = 'Total penjualan tidak valid.'
    return
  }
  if (note.value.length > 500) {
    formError.value = 'Catatan maksimal 500 karakter.'
    return
  }
  isConfirmOpen.value = true
}

async function handleSubmit() {
  if (lines.value.length === 0) return
  isSubmitting.value = true
  try {
    if (!idempotencyKey) idempotencyKey = crypto.randomUUID()
    const sale = await createDirectSale({
      items: lines.value.map(line => ({
        product_id: line.product_id,
        quantity: line.quantity,
        empty_returned: line.empty_returned
      })),
      amount_paid: total.value,
      method: method.value as PaymentMethod,
      note: note.value.trim() || undefined
    }, idempotencyKey)
    completedSale.value = sale
    lines.value = []
    note.value = ''
    idempotencyKey = ''
    isConfirmOpen.value = false
    showSuccess(`Penjualan langsung ${sale.number} berhasil dicatat.`, 'Penjualan Tersimpan')
    await loadProducts()
  } catch (error: unknown) {
    showError(error instanceof Error ? error.message : 'Gagal mencatat penjualan langsung.')
  } finally {
    isSubmitting.value = false
  }
}

function startNewSale() {
  completedSale.value = null
  formError.value = ''
  method.value = 'TUNAI'
  note.value = ''
  idempotencyKey = ''
}

// Perubahan isi transaksi membatalkan kunci lama; retry payload yang sama tetap
// memakai kunci yang sama agar backend tidak mencatat penjualan ganda.
watch([lines, method, note], () => {
  if (!isSubmitting.value) idempotencyKey = ''
}, { deep: true })

onMounted(loadProducts)
</script>

<template>
  <div class="direct-sale-page">
    <div class="page-header">
      <div>
        <span class="page-eyebrow">PG-16 · Penjualan Langsung</span>
        <h1 class="page-title"><AppIcon name="store" /> Catat Penjualan Langsung</h1>
        <p class="page-desc">
          Untuk pembeli yang datang langsung ke pangkalan tanpa akun pengecer.
          Stok fisik berkurang dan penjualan resmi tercatat tepat satu kali setelah backend mengonfirmasi.
        </p>
      </div>
    </div>

    <div class="notice notice-info">
      <AppIcon name="info" size="16" />
      <p>
        <strong>Aturan pencatatan.</strong>
        Tidak ada akun pembeli, NIK/KTP, atau integrasi MAP/WhatsApp pada V1.
        Jumlah tabung kosong yang diterima dicatat sesuai aktual dan tidak otomatis disamakan
        dengan jumlah tabung penuh yang keluar.
      </p>
    </div>

    <!-- Hasil penjualan -->
    <div v-if="completedSale" class="success-card">
      <div class="success-icon"><AppIcon name="check-circle" size="32" /></div>
      <div class="success-copy">
        <span class="success-eyebrow">BUKTI PENJUALAN RESMI</span>
        <h2>{{ completedSale.number }}</h2>
        <p>
          {{ formatDateTime(completedSale.created_at) }} · Total
          <strong>{{ formatRupiah(completedSale.total) }}</strong>
        </p>
        <p class="success-note">
          Penjualan langsung sudah lunas dan tidak menimbulkan piutang pengecer.
        </p>
      </div>
      <div class="success-actions">
        <NuxtLink v-if="salesListPath" :to="salesListPath">
          <BaseButton variant="secondary" size="sm">Lihat Daftar Penjualan</BaseButton>
        </NuxtLink>
        <BaseButton variant="primary" size="sm" @click="startNewSale">
          <AppIcon name="plus" /> Catat Penjualan Lagi
        </BaseButton>
      </div>
    </div>

    <div v-else class="sale-layout">
      <div class="main-col">
        <div class="section-card">
          <h2 class="card-title">1. Tambah Produk</h2>

          <LoadingSkeleton v-if="loadingProducts" :count="3" />

          <ErrorState
            v-else-if="loadError"
            title="Gagal Memuat Produk"
            :description="loadError"
            @retry="loadProducts"
          />

          <template v-else>
            <div class="add-form">
              <BaseSelect
                v-model="selectedProductId"
                label="Produk Aktif"
                placeholder="Pilih produk"
                :options="productOptions"
                :disabled="productOptions.length === 0"
                :helper-text="productOptions.length === 0 ? 'Tidak ada produk aktif dengan stok tersedia.' : undefined"
              />

              <div class="qty-grid">
                <BaseInput
                  v-model="selectedQty"
                  type="number"
                  :label="selectedProduct?.size_kg === null ? 'Jumlah Barang Keluar' : 'Tabung Penuh Keluar'"
                  :helper-text="selectedProduct ? `Stok tersedia: ${selectedProduct.available_qty} ${selectedProduct.size_kg === null ? 'unit' : 'tabung'}` : 'Pilih produk dulu'"
                />
                <BaseInput
                  v-if="selectedProduct?.size_kg !== null"
                  v-model="selectedEmpty"
                  type="number"
                  label="Tabung Kosong Diterima"
                  helper-text="Isi sesuai fisik aktual (boleh 0)."
                />
              </div>

              <BaseButton variant="secondary" size="md" block @click="addLine">
                <AppIcon name="plus" /> Tambah ke Daftar
              </BaseButton>
            </div>

            <p v-if="formError" class="form-error">{{ formError }}</p>

            <div v-if="lines.length === 0" class="line-empty">
              <AppIcon name="package" size="28" />
              <p>Belum ada produk pada penjualan ini.</p>
            </div>

            <div v-else class="line-list">
              <div v-for="(line, index) in lines" :key="line.product_id" class="line-item">
                <div class="line-main">
                  <strong>{{ line.product_name }}</strong>
                  <span class="line-meta">{{ line.size_kg === null ? 'Aksesoris' : `${line.size_kg} kg` }} · {{ formatRupiah(line.price) }}/{{ line.size_kg === null ? 'unit' : 'tabung' }}</span>
                </div>
                <div class="line-numbers">
                  <span>{{ line.quantity }} keluar</span>
                  <span v-if="line.size_kg !== null">{{ line.empty_returned }} kosong diterima</span>
                </div>
                <strong class="line-subtotal">{{ formatRupiah(line.price * line.quantity) }}</strong>
                <button type="button" class="line-remove" aria-label="Hapus baris" @click="removeLine(index)">
                  <AppIcon name="trash" size="15" />
                </button>
              </div>
            </div>
          </template>
        </div>

        <div class="section-card">
          <h2 class="card-title">2. Pembayaran Penuh</h2>
          <p class="section-desc">
            Penjualan langsung wajib dibayar penuh saat transaksi. Nominal pembayaran mengikuti total dari harga produk.
          </p>

          <BaseSelect v-model="method" label="Metode Pembayaran" :options="methodOptions" />

          <BaseTextarea
            v-model="note"
            label="Catatan (opsional)"
            :rows="2"
            placeholder="Contoh: Pembeli membawa 2 tabung kosong."
            helper-text="Maksimal 500 karakter."
          />
        </div>
      </div>

      <aside class="side-col">
        <div class="summary-card">
          <h3 class="summary-title">Ringkasan Penjualan</h3>

          <div class="summary-row">
            <span>Jumlah jenis produk</span>
            <strong>{{ lines.length }} jenis</strong>
          </div>
          <div class="summary-row">
            <span>Total barang keluar</span>
            <strong>{{ totalQuantity }} unit</strong>
          </div>
          <div class="summary-row">
            <span>Total tabung kosong</span>
            <strong>{{ lines.reduce((sum, line) => sum + line.empty_returned, 0) }} tabung</strong>
          </div>

          <hr class="summary-hr" />

          <div class="summary-total">
            <span>Total Dibayar</span>
            <strong>{{ formatRupiah(total) }}</strong>
          </div>

          <p class="summary-note">
            Pembayaran penjualan langsung harus sama dengan total transaksi.
          </p>

          <BaseButton variant="primary" size="lg" block :disabled="lines.length === 0" @click="openConfirm">
            <AppIcon name="check-circle" /> Konfirmasi Penjualan
          </BaseButton>
        </div>

        <div class="info-card">
          <h3 class="info-title">Dampak Stok</h3>
          <ul class="impact-list">
            <li>Stok penuh berkurang sesuai jumlah tabung yang keluar.</li>
            <li>Stok kosong bertambah sesuai jumlah aktual yang diterima.</li>
            <li>Stok yang sedang dialokasikan untuk pesanan tidak dapat dijual langsung.</li>
          </ul>
        </div>
      </aside>
    </div>

    <!-- Modal konfirmasi -->
    <BaseModal
      :is-open="isConfirmOpen"
      title="Konfirmasi Penjualan Langsung"
      size="md"
      :closable="!isSubmitting"
      @close="isConfirmOpen = false"
    >
      <template #body>
        <div class="modal-body">
          <p class="modal-intro">Periksa rincian penjualan sebelum disimpan. Penjualan tidak dapat diubah setelah tercatat.</p>

          <div class="review-box">
            <div v-for="line in lines" :key="line.product_id" class="review-line">
              <div>
                <strong>{{ line.product_name }}</strong>
                <span class="review-meta">{{ line.quantity }} keluar<span v-if="line.size_kg !== null"> · {{ line.empty_returned }} kosong diterima</span></span>
              </div>
              <strong>{{ formatRupiah(line.price * line.quantity) }}</strong>
            </div>
          </div>

          <div class="review-total">
            <span>Total dibayar ({{ methodLabel(method) }})</span>
            <strong>{{ formatRupiah(total) }}</strong>
          </div>

          <p v-if="note.trim()" class="review-note"><strong>Catatan:</strong> {{ note.trim() }}</p>

          <p class="modal-warning">
            <AppIcon name="alert-triangle" size="14" />
            Pastikan jumlah tabung kosong sudah sesuai fisik. Frontend tidak menghitung ulang saldo stok;
            backend tetap menjadi sumber kebenaran.
          </p>
        </div>
      </template>

      <template #footer>
        <BaseButton variant="secondary" :disabled="isSubmitting" @click="isConfirmOpen = false">Batal</BaseButton>
        <BaseButton variant="primary" :loading="isSubmitting" @click="handleSubmit">
          <AppIcon name="check" /> Ya, Simpan Penjualan
        </BaseButton>
      </template>
    </BaseModal>
  </div>
</template>

<style scoped>
.direct-sale-page {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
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

.success-card {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
  background-color: var(--color-success-bg);
  border: 1px solid var(--color-success-border);
  border-radius: var(--radius-lg);
  padding: var(--space-5);
}

@media (min-width: 768px) {
  .success-card {
    flex-direction: row;
    align-items: flex-start;
  }
}

.success-icon {
  color: var(--color-success);
}

.success-copy {
  flex: 1 1 auto;
}

.success-eyebrow {
  font-size: 10px;
  font-weight: 800;
  letter-spacing: 0.06em;
  color: var(--color-success);
}

.success-copy h2 {
  margin: 2px 0;
  font-size: var(--font-size-xl);
  font-weight: 800;
}

.success-copy p {
  margin: 0;
  font-size: var(--font-size-sm);
}

.success-note {
  color: var(--color-text-muted);
  font-size: var(--font-size-xs);
  margin-top: 4px;
}

.success-actions {
  display: flex;
  gap: var(--space-2);
  flex-wrap: wrap;
}

.sale-layout {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
}

@media (min-width: 960px) {
  .sale-layout {
    flex-direction: row;
    align-items: flex-start;
  }
}

.main-col {
  flex: 1 1 0;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
}

.side-col {
  width: 100%;
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
}

@media (min-width: 960px) {
  .side-col {
    width: 320px;
    flex-shrink: 0;
  }
}

.section-card,
.summary-card,
.info-card {
  background-color: var(--color-surface);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
  padding: var(--space-5);
  box-shadow: var(--shadow-xs);
}

.card-title {
  margin: 0 0 var(--space-3);
  font-size: var(--font-size-md);
  font-weight: 700;
  color: var(--color-text);
}

.section-desc {
  margin: 0 0 var(--space-3);
  font-size: var(--font-size-xs);
  color: var(--color-text-muted);
  line-height: 1.5;
}

.add-form {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
}

.qty-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: var(--space-3);
}

.form-error {
  margin: var(--space-2) 0 0;
  font-size: var(--font-size-xs);
  font-weight: 600;
  color: var(--color-danger);
}

.line-empty {
  margin-top: var(--space-3);
  padding: var(--space-5);
  border: 1px dashed var(--color-border);
  border-radius: var(--radius-md);
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--space-2);
  color: var(--color-text-muted);
  font-size: var(--font-size-xs);
}

.line-empty p {
  margin: 0;
}

.line-list {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
  margin-top: var(--space-3);
}

.line-item {
  display: grid;
  grid-template-columns: 1fr auto;
  gap: 4px var(--space-3);
  padding: var(--space-3);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  background-color: var(--color-surface-subtle);
  font-size: var(--font-size-xs);
}

.line-main {
  display: flex;
  flex-direction: column;
}

.line-meta {
  color: var(--color-text-muted);
  font-size: 11px;
}

.line-numbers {
  display: flex;
  flex-direction: column;
  gap: 1px;
  color: var(--color-text-muted);
}

.line-subtotal {
  grid-column: 2 / 3;
  grid-row: 1 / 2;
  text-align: right;
  font-size: var(--font-size-sm);
}

.line-remove {
  grid-column: 2 / 3;
  justify-self: end;
  color: var(--color-danger);
  padding: 2px;
}

.summary-title,
.info-title {
  margin: 0 0 var(--space-3);
  padding-bottom: var(--space-2);
  border-bottom: 1px solid var(--color-border);
  font-size: var(--font-size-sm);
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.04em;
}

.summary-row {
  display: flex;
  justify-content: space-between;
  gap: var(--space-2);
  font-size: var(--font-size-xs);
  color: var(--color-text-muted);
  margin-bottom: 6px;
}

.summary-row strong {
  color: var(--color-text);
}

.summary-hr {
  border: none;
  border-top: 1px dashed var(--color-border);
  margin: var(--space-3) 0;
}

.summary-total {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  gap: var(--space-2);
  font-size: var(--font-size-sm);
  font-weight: 700;
}

.summary-total strong {
  font-size: var(--font-size-xl);
  color: var(--color-primary-700);
}

.summary-note {
  margin: var(--space-2) 0 var(--space-3);
  font-size: 11px;
  color: var(--color-text-muted);
  line-height: 1.4;
}

.impact-list {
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
  background-color: var(--color-surface-subtle);
  padding: var(--space-3);
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
  font-size: var(--font-size-xs);
}

.review-line {
  display: flex;
  justify-content: space-between;
  gap: var(--space-3);
}

.review-line > div {
  display: flex;
  flex-direction: column;
}

.review-meta {
  color: var(--color-text-muted);
  font-size: 11px;
}

.review-total {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  gap: var(--space-2);
  font-size: var(--font-size-sm);
  font-weight: 700;
}

.review-total strong {
  font-size: var(--font-size-lg);
  color: var(--color-primary-700);
}

.review-note {
  margin: 0;
  font-size: var(--font-size-xs);
  color: var(--color-text-muted);
}

.modal-warning {
  display: flex;
  align-items: flex-start;
  gap: 6px;
  margin: 0;
  padding: var(--space-3);
  border-radius: var(--radius-md);
  background-color: var(--color-warning-bg);
  border: 1px solid var(--color-warning-border);
  color: #92400e;
  font-size: 11px;
  line-height: 1.5;
}
</style>
