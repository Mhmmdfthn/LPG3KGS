<script setup lang="ts">
import type { Complaint } from '~/composables/useProductFeedback'

definePageMeta({ layout: 'retailer' })
useHead({ title: 'Komplain Saya - LPG3KGS' })

const { loadMyComplaints } = useProductFeedback()
const { showError } = useNotification()

const complaints = ref<Complaint[]>([])
const pagination = ref({ page: 1, limit: 20, total: 0 })
const loading = ref(false)

const totalPages = computed(() => Math.max(1, Math.ceil(pagination.value.total / pagination.value.limit)))
const statusMeta: Record<Complaint['status'], { label: string; variant: 'warning' | 'info' | 'success' }> = {
  BARU: { label: 'Baru', variant: 'warning' },
  DIPROSES: { label: 'Diproses', variant: 'info' },
  SELESAI: { label: 'Selesai', variant: 'success' },
}

async function load(page = 1) {
  loading.value = true
  try {
    const result = await loadMyComplaints(page, pagination.value.limit)
    complaints.value = result.items
    pagination.value = result.pagination
  } catch (error: unknown) {
    showError(error instanceof Error ? error.message : 'Gagal memuat komplain.')
  } finally {
    loading.value = false
  }
}

onMounted(() => load())
</script>

<template>
  <div class="complaints-page">
    <header class="page-header">
      <div>
        <span class="eyebrow">Pusat Bantuan</span>
        <h1>Komplain Saya</h1>
        <p>Pantau tindak lanjut dan baca balasan dari admin pangkalan.</p>
      </div>
      <BaseButton variant="secondary" :loading="loading" @click="load(pagination.page)">
        <AppIcon name="refresh" size="14" />
        Muat Ulang
      </BaseButton>
    </header>

    <div v-if="loading && !complaints.length" class="state-card">
      <LoadingSkeleton />
    </div>

    <div v-else-if="complaints.length" class="complaint-list">
      <article v-for="item in complaints" :key="item.id" class="complaint-card">
        <div class="complaint-top">
          <div class="complaint-heading">
            <h2>{{ item.subject }}</h2>
            <p>{{ item.product_name || 'Komplain umum' }} · Dikirim {{ formatDateTime(item.created_at) }}</p>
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
        description="Komplain yang Anda kirim akan muncul di sini bersama status dan balasan admin."
      >
        <template #actions>
          <NuxtLink to="/retailer/catalog">
            <BaseButton variant="secondary">Kembali ke Katalog</BaseButton>
          </NuxtLink>
        </template>
      </EmptyState>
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

.page-header h1 {
  margin: 3px 0 0;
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

.complaint-heading h2 {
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

@media (min-width: 768px) {
  .page-header {
    flex-direction: row;
    align-items: center;
    justify-content: space-between;
  }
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
