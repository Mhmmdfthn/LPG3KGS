<script setup lang="ts">
import type { Complaint } from '~/composables/useProductFeedback'

definePageMeta({ layout: 'retailer' })
useHead({ title: 'Komplain Saya - LPG3KGS' })

const { loadMyComplaints, submitComplaint } = useProductFeedback()
const { products, ensureLoaded } = useProducts()
const { showSuccess, showError } = useNotification()
const { refreshPortalBadges } = useRetailerPortal()

const complaints = ref<Complaint[]>([])
const pagination = ref({ page: 1, limit: 20, total: 0 })
const loading = ref(false)
const loadError = ref('')

// Form Ajukan Komplain (sesuai POST /api/complaints)
const selectedProductId = ref('')
const subject = ref('')
const message = ref('')
const formError = ref('')
const submitting = ref(false)

const activeProducts = computed(() => products.value.filter(p => p.active))
const totalPages = computed(() => Math.max(1, Math.ceil(pagination.value.total / pagination.value.limit)))
const statusMeta: Record<Complaint['status'], { label: string; variant: 'warning' | 'info' | 'success' }> = {
  BARU: { label: 'Baru', variant: 'warning' },
  DIPROSES: { label: 'Diproses', variant: 'info' },
  SELESAI: { label: 'Selesai', variant: 'success' },
}

async function load(page = 1) {
  loading.value = true
  loadError.value = ''
  try {
    const result = await loadMyComplaints(page, pagination.value.limit)
    complaints.value = result.items
    pagination.value = result.pagination
  } catch (error: unknown) {
    loadError.value = error instanceof Error ? error.message : 'Gagal memuat komplain.'
    showError(loadError.value)
  } finally {
    loading.value = false
  }
}

async function handleSubmitComplaint() {
  formError.value = ''
  const trimmedSubject = subject.value.trim()
  const trimmedMessage = message.value.trim()

  if (trimmedSubject.length < 3 || trimmedSubject.length > 160) {
    formError.value = 'Subjek komplain wajib diisi antara 3 hingga 160 karakter.'
    return
  }
  if (trimmedMessage.length < 10 || trimmedMessage.length > 2000) {
    formError.value = 'Uraian komplain wajib diisi antara 10 hingga 2000 karakter.'
    return
  }

  submitting.value = true
  try {
    await submitComplaint({
      product_id: selectedProductId.value || undefined,
      subject: trimmedSubject,
      message: trimmedMessage,
    })
    selectedProductId.value = ''
    subject.value = ''
    message.value = ''
    showSuccess('Komplain Anda berhasil dikirim dan akan ditindaklanjuti admin pangkalan.', 'Komplain Terkirim')
    await Promise.allSettled([load(1), refreshPortalBadges(true)])
  } catch (error: unknown) {
    showError(error instanceof Error ? error.message : 'Gagal mengirim komplain.')
  } finally {
    submitting.value = false
  }
}

onMounted(async () => {
  await Promise.allSettled([ensureLoaded(), load()])
})
</script>

<template>
  <div class="complaints-page">
    <header class="page-header">
      <div class="page-header-left">
        <NuxtLink to="/retailer/catalog" class="back-icon-btn" aria-label="Kembali ke Katalog" title="Kembali ke Katalog">
          <AppIcon name="arrow-left" size="18" />
        </NuxtLink>
        <div>
          <span class="eyebrow">Pusat Bantuan Mitra</span>
          <h1>Komplain Saya</h1>
          <p>Ajukan kendala tabung atau pantau tindak lanjut beserta balasan admin pangkalan.</p>
        </div>
      </div>

      <div class="header-actions">
        <BaseButton variant="secondary" size="sm" :loading="loading" @click="load(pagination.page)">
          <AppIcon name="refresh" size="14" />
          Muat Ulang
        </BaseButton>
        <NuxtLink to="/retailer/catalog">
          <BaseButton variant="primary" size="sm">Kembali ke Katalog</BaseButton>
        </NuxtLink>
      </div>
    </header>

    <div class="complaints-grid">
      <!-- Kolom Kiri: Form Pengajuan Komplain Nyata -->
      <section class="form-card" aria-labelledby="complaint-form-heading">
        <h2 id="complaint-form-heading" class="section-heading">Ajukan Komplain Baru</h2>
        <p class="section-desc">
          Laporkan kendala tabung bocor, segel rusak, selisih jumlah, atau pelayanan pangkalan.
        </p>

        <form class="complaint-form" @submit.prevent="handleSubmitComplaint">
          <div class="form-group">
            <label class="form-label" for="complaint-product">Produk Terkait (Opsional)</label>
            <select id="complaint-product" v-model="selectedProductId" class="form-select">
              <option value="">Komplain Umum / Layanan Pangkalan</option>
              <option v-for="prod in activeProducts" :key="prod.id" :value="prod.id">
                {{ prod.name }}
              </option>
            </select>
          </div>

          <BaseInput
            v-model="subject"
            label="Subjek Kendala"
            placeholder="Contoh: 1 tabung segel longgar saat pengambilan"
            maxlength="160"
            required
          />

          <div class="form-group">
            <label class="form-label" for="complaint-message">Uraian Detail Komplain</label>
            <textarea
              id="complaint-message"
              v-model="message"
              class="form-textarea"
              rows="4"
              maxlength="2000"
              placeholder="Jelaskan kronologi, nomor pesanan terkait, atau jumlah tabung bermasalah..."
              required
            />
            <span class="char-count">{{ message.length }}/2000 karakter</span>
          </div>

          <p v-if="formError" class="form-error" role="alert">{{ formError }}</p>

          <BaseButton type="submit" variant="primary" block :loading="submitting">
            Kirim Laporan Komplain
          </BaseButton>
        </form>
      </section>

      <!-- Kolom Kanan: Riwayat & Status Komplain -->
      <section class="history-col" aria-labelledby="complaint-history-heading">
        <h2 id="complaint-history-heading" class="history-title">Riwayat &amp; Status Komplain</h2>

        <div v-if="loading && !complaints.length" class="state-card">
          <LoadingSkeleton :count="3" />
        </div>

        <ErrorState
          v-else-if="loadError && !complaints.length"
          title="Gagal Memuat Komplain"
          :message="loadError"
          @retry="load(pagination.page)"
        />

        <div v-else-if="complaints.length" class="complaint-list">
          <article v-for="item in complaints" :key="item.id" class="complaint-card">
            <div class="complaint-top">
              <div class="complaint-heading">
                <h3>{{ item.subject }}</h3>
                <p>{{ item.product_name || 'Komplain umum' }} &middot; Dikirim {{ formatDateTime(item.created_at) }}</p>
              </div>
              <StatusBadge
                :variant="statusMeta[item.status].variant"
                :label="statusMeta[item.status].label"
                size="sm"
              />
            </div>

            <div class="message-block">
              <span class="message-label">Pesan Anda</span>
              <p>{{ item.message }}</p>
            </div>

            <div v-if="item.admin_note" class="reply-block">
              <div class="reply-heading">
                <AppIcon name="chat" size="16" />
                <strong>Balasan Admin</strong>
                <span>{{ formatDateTime(item.updated_at) }}</span>
              </div>
              <p>{{ item.admin_note }}</p>
            </div>
            <div v-else class="waiting-reply">
              Belum ada balasan. Admin pangkalan akan menindaklanjuti komplain Anda.
            </div>
          </article>

          <div v-if="totalPages > 1" class="pagination-footer">
            <PaginationNav
              :current-page="pagination.page"
              :total-pages="totalPages"
              :total-items="pagination.total"
              :page-size="pagination.limit"
              @update:page="load($event)"
            />
          </div>
        </div>

        <div v-else class="empty-card">
          <EmptyState
            title="Belum Ada Komplain"
            description="Komplain yang Anda kirim melalui formulir di samping atau halaman produk akan muncul di sini."
          >
            <template #actions>
              <NuxtLink to="/retailer/catalog">
                <BaseButton variant="secondary">Kembali ke Katalog</BaseButton>
              </NuxtLink>
            </template>
          </EmptyState>
        </div>
      </section>
    </div>
  </div>
</template>

<style scoped>
.complaints-page {
  display: flex;
  flex-direction: column;
  gap: var(--space-5);
  padding-bottom: var(--space-8);
}

.page-header {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
}

@media (min-width: 768px) {
  .page-header {
    flex-direction: row;
    align-items: center;
    justify-content: space-between;
  }
}

.page-header-left {
  display: flex;
  align-items: flex-start;
  gap: var(--space-3);
}

.back-icon-btn {
  width: 38px;
  height: 38px;
  border-radius: var(--radius-md);
  background-color: var(--color-surface);
  border: 1px solid var(--color-border);
  color: var(--color-text);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  margin-top: 2px;
  transition: all var(--transition-fast);
}

.back-icon-btn:hover {
  background-color: var(--color-primary-50);
  border-color: var(--color-primary-600);
  color: var(--color-primary-700);
}

.page-header h1 {
  margin: 2px 0 0;
  color: var(--color-text);
  font-size: var(--font-size-2xl);
  font-weight: 800;
}

.page-header p {
  margin-top: var(--space-1);
  color: var(--color-text-muted);
  font-size: var(--font-size-sm);
}

.eyebrow {
  color: var(--color-primary-700);
  font-size: var(--font-size-xs);
  font-weight: 800;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}

.header-actions {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  flex-wrap: wrap;
}

.complaints-grid {
  display: grid;
  grid-template-columns: 1fr;
  gap: var(--space-5);
  align-items: start;
}

@media (min-width: 960px) {
  .complaints-grid {
    grid-template-columns: minmax(320px, 420px) minmax(0, 1fr);
  }
}

.form-card {
  background-color: var(--color-surface);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-xl);
  padding: var(--space-5);
  box-shadow: var(--shadow-xs);
}

.section-heading,
.history-title {
  font-size: var(--font-size-md);
  font-weight: 800;
  color: var(--color-text);
  margin: 0;
}

.history-title {
  margin-bottom: var(--space-3);
}

.section-desc {
  margin: 4px 0 var(--space-4);
  font-size: var(--font-size-xs);
  color: var(--color-text-muted);
  line-height: 1.45;
}

.complaint-form {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
}

.form-group {
  display: flex;
  flex-direction: column;
}

.form-label {
  font-size: var(--font-size-sm);
  font-weight: 600;
  color: var(--color-text);
  margin-bottom: var(--space-1);
}

.form-select,
.form-textarea {
  width: 100%;
  padding: 10px 12px;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  background-color: var(--color-surface);
  font-family: inherit;
  font-size: var(--font-size-sm);
  color: var(--color-text);
}

.form-textarea {
  resize: vertical;
}

.form-select:focus,
.form-textarea:focus {
  outline: none;
  border-color: var(--color-primary-600);
  box-shadow: 0 0 0 3px rgba(5, 150, 105, 0.12);
}

.char-count {
  margin-top: 4px;
  font-size: var(--font-size-xs);
  color: var(--color-text-subtle);
}

.form-error {
  font-size: var(--font-size-xs);
  font-weight: 600;
  color: var(--color-danger);
  margin: 0;
}

.complaint-list {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
}

.complaint-card,
.empty-card,
.state-card {
  padding: var(--space-5);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-xl);
  background: var(--color-surface);
  box-shadow: var(--shadow-xs);
}

.complaint-top {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: var(--space-3);
  padding-bottom: var(--space-3);
  border-bottom: 1px solid var(--color-border);
}

.complaint-heading {
  min-width: 0;
}

.complaint-heading h3 {
  color: var(--color-text);
  font-size: var(--font-size-md);
  font-weight: 800;
}

.complaint-heading p {
  margin-top: 4px;
  color: var(--color-text-muted);
  font-size: var(--font-size-xs);
}

.message-block {
  padding: var(--space-4) 0;
}

.message-label {
  color: var(--color-text-subtle);
  font-size: var(--font-size-xs);
  font-weight: 700;
  text-transform: uppercase;
}

.message-block p,
.reply-block p {
  margin-top: 5px;
  color: var(--color-text);
  font-size: var(--font-size-sm);
  line-height: 1.6;
  white-space: pre-line;
}

.reply-block {
  padding: var(--space-3) var(--space-4);
  border: 1px solid var(--color-primary-100);
  border-radius: var(--radius-lg);
  background: var(--color-primary-50);
}

.reply-heading {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  color: var(--color-primary-800);
  font-size: var(--font-size-sm);
}

.reply-heading span {
  margin-left: auto;
  color: var(--color-text-muted);
  font-size: var(--font-size-xs);
  font-weight: 400;
}

.waiting-reply {
  padding: var(--space-3) var(--space-4);
  border-radius: var(--radius-lg);
  background: var(--color-surface-subtle);
  color: var(--color-text-muted);
  font-size: var(--font-size-sm);
}

.empty-card {
  padding: var(--space-6);
}

.state-card {
  min-height: 120px;
}

.pagination-footer {
  padding-top: var(--space-2);
}

@media (max-width: 520px) {
  .complaint-card {
    padding: var(--space-4);
  }

  .complaint-top {
    flex-direction: column;
  }

  .reply-heading {
    flex-wrap: wrap;
  }

  .reply-heading span {
    width: 100%;
    margin-left: 24px;
  }
}
</style>
