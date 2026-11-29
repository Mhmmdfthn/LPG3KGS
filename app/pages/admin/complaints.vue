<script setup lang="ts">
import type { Complaint } from '~/composables/useProductFeedback'

definePageMeta({ layout: 'admin' })

const { api } = useApi()
const { showSuccess, showError } = useNotification()

const items = ref<Complaint[]>([])
const pagination = ref({ page: 1, limit: 20, total: 0 })
const loading = ref(false)
const statusFilter = ref('')
const searchQuery = ref('')

const selected = ref<Complaint | null>(null)
const isModalOpen = ref(false)
const saving = ref(false)
const form = reactive<{ status: Complaint['status']; note: string }>({ status: 'BARU', note: '' })

const statusMeta: Record<string, { label: string; variant: 'warning' | 'info' | 'success' }> = {
  BARU: { label: 'Baru', variant: 'warning' },
  DIPROSES: { label: 'Diproses', variant: 'info' },
  SELESAI: { label: 'Selesai', variant: 'success' },
}

const totalPages = computed(() => Math.max(1, Math.ceil(pagination.value.total / pagination.value.limit)))

async function load(page = 1) {
  loading.value = true
  try {
    const query = new URLSearchParams({ page: String(page), limit: String(pagination.value.limit) })
    if (statusFilter.value) query.set('status', statusFilter.value)
    if (searchQuery.value.trim()) query.set('q', searchQuery.value.trim())
    const result = await api<{ items: Complaint[]; pagination: typeof pagination.value }>(`/complaints?${query}`)
    items.value = result.items
    pagination.value = result.pagination
  } catch (err: any) {
    showError(err?.message || 'Gagal memuat komplain.')
  } finally {
    loading.value = false
  }
}

onMounted(() => load())
watch(statusFilter, () => load(1))

function openModal(item: Complaint) {
  selected.value = item
  form.status = item.status
  form.note = item.admin_note || ''
  isModalOpen.value = true
}

async function save() {
  if (!selected.value) return
  saving.value = true
  try {
    await api(`/complaints/${selected.value.id}`, {
      method: 'PATCH',
      body: { status: form.status, note: form.note.trim() || undefined },
    })
    showSuccess('Status dan catatan komplain berhasil disimpan.', 'Komplain Diperbarui')
    isModalOpen.value = false
    await load(pagination.value.page)
  } catch (err: any) {
    showError(err?.message || 'Gagal memperbarui komplain.')
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <div class="page-container">
    <div class="page-header">
      <div>
        <h1 class="page-title">Komplain Pelanggan</h1>
        <p class="page-subtitle">
          Tindak lanjuti komplain yang dikirim pengecer dari halaman detail produk.
        </p>
      </div>
      <BaseButton variant="secondary" :loading="loading" @click="load(pagination.page)">
        <AppIcon name="refresh" size="14" /> Muat Ulang
      </BaseButton>
    </div>

    <div class="toolbar-card">
      <form class="toolbar-search" @submit.prevent="load(1)">
        <BaseInput v-model="searchQuery" placeholder="Cari subjek, pesan, atau nama pengecer..." />
      </form>
      <div class="toolbar-filter">
        <label for="complaint-status" class="filter-label">Status</label>
        <select id="complaint-status" v-model="statusFilter" class="filter-select">
          <option value="">Semua Status</option>
          <option value="BARU">Baru</option>
          <option value="DIPROSES">Diproses</option>
          <option value="SELESAI">Selesai</option>
        </select>
        <BaseButton variant="primary" @click="load(1)">Cari</BaseButton>
      </div>
    </div>

    <div v-if="items.length" class="table-card">
      <BaseTable hoverable>
        <template #head>
          <tr>
            <th>Tanggal</th>
            <th>Pengecer</th>
            <th>Produk</th>
            <th>Komplain</th>
            <th>Status</th>
            <th class="text-right">Aksi</th>
          </tr>
        </template>
        <tr v-for="item in items" :key="item.id">
          <td class="nowrap">{{ formatDateTime(item.created_at) }}</td>
          <td>
            <strong>{{ item.business_name || item.user_name }}</strong>
            <span class="sub-text">{{ item.contact }}</span>
          </td>
          <td>{{ item.product_name || '-' }}</td>
          <td class="message-cell">
            <strong>{{ item.subject }}</strong>
            <span class="sub-text">{{ item.message }}</span>
            <span v-if="item.admin_note" class="admin-note">Balasan admin: {{ item.admin_note }}</span>
          </td>
          <td>
            <StatusBadge
              :variant="statusMeta[item.status]?.variant"
              :label="statusMeta[item.status]?.label || item.status"
              size="sm"
            />
          </td>
          <td class="text-right">
            <BaseButton variant="ghost" size="sm" @click="openModal(item)">Tangani</BaseButton>
          </td>
        </tr>
      </BaseTable>
      <div class="pagination-footer">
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
        v-if="!loading"
        title="Belum Ada Komplain"
        :description="statusFilter || searchQuery
          ? 'Tidak ada komplain yang sesuai dengan filter Anda.'
          : 'Komplain dari pengecer akan muncul di sini.'"
      />
      <p v-else class="loading-note">Memuat komplain...</p>
    </div>

    <BaseModal
      :is-open="isModalOpen"
      title="Tangani Komplain"
      max-width="560px"
      @close="isModalOpen = false"
    >
      <div v-if="selected" class="detail-stack">
        <div class="detail-box">
          <strong>{{ selected.subject }}</strong>
          <span class="sub-text">{{ selected.product_name || 'Tanpa produk' }} • {{ selected.business_name || selected.user_name }}</span>
          <p class="detail-message">{{ selected.message }}</p>
        </div>

        <div>
          <label class="form-label" for="complaint-new-status">Status</label>
          <select id="complaint-new-status" v-model="form.status" class="filter-select block">
            <option value="BARU">Baru</option>
            <option value="DIPROSES">Diproses</option>
            <option value="SELESAI">Selesai</option>
          </select>
        </div>

        <div>
          <label class="form-label" for="complaint-note">Balasan untuk Pengecer (opsional)</label>
          <textarea
            id="complaint-note"
            v-model="form.note"
            class="form-textarea"
            rows="3"
            maxlength="1000"
            placeholder="Tulis jawaban yang akan dibaca pengecer..."
          />
        </div>
      </div>

      <template #footer>
        <div class="modal-footer-btns">
          <BaseButton variant="secondary" :disabled="saving" @click="isModalOpen = false">Batal</BaseButton>
          <BaseButton variant="primary" :loading="saving" @click="save">Simpan</BaseButton>
        </div>
      </template>
    </BaseModal>
  </div>
</template>

<style scoped>
.page-container {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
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

.page-title {
  font-size: var(--font-size-2xl);
  font-weight: 800;
  color: var(--color-text);
  margin: 0;
}

.page-subtitle {
  font-size: var(--font-size-sm);
  color: var(--color-text-muted);
  margin-top: var(--space-1);
}

.toolbar-card {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
  padding: var(--space-4);
  background-color: var(--color-surface);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
}

@media (min-width: 768px) {
  .toolbar-card {
    flex-direction: row;
    align-items: center;
    justify-content: space-between;
  }

  .toolbar-search {
    flex: 1;
    max-width: 480px;
  }
}

.toolbar-filter {
  display: flex;
  align-items: center;
  gap: var(--space-2);
}

.filter-label {
  font-size: var(--font-size-sm);
  font-weight: 500;
  color: var(--color-text-muted);
  white-space: nowrap;
}

.filter-select {
  height: 40px;
  padding: 0 var(--space-3);
  font-size: var(--font-size-sm);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  background-color: var(--color-surface);
  color: var(--color-text);
}

.filter-select.block {
  width: 100%;
}

.table-card,
.empty-card {
  background-color: var(--color-surface);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-xl);
  overflow: hidden;
  box-shadow: var(--shadow-sm);
}

.empty-card {
  padding: var(--space-6);
}

.loading-note {
  text-align: center;
  font-size: var(--font-size-sm);
  color: var(--color-text-muted);
}

.pagination-footer {
  padding: var(--space-4);
  border-top: 1px solid var(--color-border);
}

.nowrap {
  white-space: nowrap;
}

.sub-text {
  display: block;
  font-size: var(--font-size-xs);
  color: var(--color-text-muted);
  margin-top: 2px;
}

.message-cell {
  max-width: 340px;
}

.admin-note {
  display: block;
  margin-top: 4px;
  font-size: var(--font-size-xs);
  color: var(--color-primary-700);
}

.text-right {
  text-align: right;
}

.detail-stack {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
}

.detail-box {
  padding: var(--space-3);
  background-color: var(--color-surface-subtle);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
}

.detail-message {
  margin: var(--space-2) 0 0;
  font-size: var(--font-size-sm);
  color: var(--color-text-muted);
  line-height: 1.55;
  white-space: pre-line;
}

.form-label {
  display: block;
  font-size: var(--font-size-sm);
  font-weight: 600;
  color: var(--color-text);
  margin-bottom: var(--space-1);
}

.form-textarea {
  width: 100%;
  padding: 10px 12px;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  font-family: inherit;
  font-size: var(--font-size-sm);
  color: var(--color-text);
  resize: vertical;
}

.form-textarea:focus {
  outline: none;
  border-color: var(--color-primary-600);
  box-shadow: 0 0 0 3px rgba(5, 150, 105, 0.12);
}

.modal-footer-btns {
  display: flex;
  justify-content: flex-end;
  gap: var(--space-2);
  width: 100%;
}
</style>
