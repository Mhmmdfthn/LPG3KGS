<script setup lang="ts">
import { formatDateTime } from '~/composables/useFormatters'
import type { PageResult } from '~/types/models'
definePageMeta({ layout: 'admin' })
const { api } = useApi(); const filters = reactive({ q: '', action: '', from: '', to: '' }); const page = ref(1); const limit = 20; const rows = ref<any[]>([]); const pagination = ref({ page: 1, limit, total: 0 }); const loading = ref(true); const errorMessage = ref(''); const totalPages = computed(() => Math.ceil(pagination.value.total / limit) || 1)
async function load(target = 1) { page.value = target; loading.value = true; errorMessage.value = ''; try { const query = new URLSearchParams({ page: String(page.value), limit: String(limit) }); for (const [key, value] of Object.entries(filters)) if (value) query.set(key, value); const result = await api<PageResult<any>>(`/audit-logs?${query}`); rows.value = result.items; pagination.value = result.pagination } catch (error: any) { rows.value = []; errorMessage.value = error.message || 'Gagal memuat riwayat audit.' } finally { loading.value = false } }
function reset() { Object.assign(filters, { q: '', action: '', from: '', to: '' }); load(1) }
function auditSummary(value: unknown): string { if (value === null || value === undefined) return '—'; const text = JSON.stringify(value); return text.length > 180 ? `${text.slice(0, 177)}...` : text }
function auditDetail(value: unknown): string { return value === null || value === undefined ? 'Tidak ada perubahan' : JSON.stringify(value, null, 2) }
onMounted(() => load())
</script>
<template><div class="report-page"><div class="page-header"><div><span class="page-eyebrow">PG-21 · Audit</span><h1 class="page-title"><AppIcon name="history" /> Riwayat Audit</h1><p class="page-desc">Catatan baca-saja aktivitas penting pengguna dan transaksi.</p></div><NuxtLink to="/admin/reports/inventory"><BaseButton variant="secondary" size="sm">Laporan Stok</BaseButton></NuxtLink></div><div class="filter-card"><div class="filter-grid"><input v-model="filters.q" class="filter-select" placeholder="Cari objek atau ringkasan"><input v-model="filters.action" class="filter-select" placeholder="Aksi, mis. ORDER_COMPLETED"><input v-model="filters.from" type="date" class="filter-select"><input v-model="filters.to" type="date" class="filter-select"><BaseButton variant="primary" size="sm" :loading="loading" @click="load(1)">Terapkan</BaseButton><BaseButton variant="ghost" size="sm" @click="reset">Reset</BaseButton></div></div><div v-if="errorMessage" class="notice notice-error">{{ errorMessage }}</div><LoadingSkeleton v-if="loading" :count="5" /><template v-else><EmptyState v-if="!rows.length" title="Belum ada aktivitas" description="Tidak ada audit log sesuai filter." /><div v-else class="table-wrap"><table class="data-table"><thead><tr><th>Waktu</th><th>Pelaku</th><th>Aksi</th><th>Objek</th><th>Ringkasan perubahan</th></tr></thead><tbody><tr v-for="row in rows" :key="row.id"><td>{{ formatDateTime(row.created_at) }}</td><td>{{ row.actor_name || row.actor_id || '-' }}</td><td><code class="action-code">{{ row.action }}</code></td><td><span class="entity-type">{{ row.entity_type }}</span><small>{{ row.entity_id }}</small></td><td><div class="audit-summary">{{ auditSummary(row.before_data) }} → {{ auditSummary(row.after_data) }}</div><details class="audit-details"><summary>Lihat detail</summary><pre>{{ auditDetail({ before: row.before_data, after: row.after_data }) }}</pre></details></td></tr></tbody></table></div><PaginationNav :current-page="page" :total-pages="totalPages" :total-items="pagination.total" :page-size="limit" @update:page="load" /></template></div></template>

<style scoped>
.report-page { display: flex; flex-direction: column; gap: var(--space-5); padding-bottom: var(--space-8); }
.page-header { display: flex; justify-content: space-between; align-items: flex-start; gap: var(--space-4); }
.page-eyebrow { display: block; color: var(--color-primary-600); font-size: var(--font-size-xs); font-weight: 800; letter-spacing: .08em; text-transform: uppercase; margin-bottom: 4px; }
.page-title { display: flex; align-items: center; gap: var(--space-2); margin: 0; font-size: var(--font-size-2xl); color: var(--color-text); }
.page-desc { margin: 4px 0 0; color: var(--color-text-muted); }
.filter-card { background: var(--color-surface); border: 1px solid var(--color-border); border-radius: var(--radius-lg); padding: var(--space-4); }
.filter-grid { display: grid; grid-template-columns: minmax(180px, 1.5fr) minmax(180px, 1.2fr) repeat(2, minmax(130px, 1fr)) auto auto; gap: var(--space-3); align-items: end; }
.filter-select { width: 100%; min-height: 40px; padding: 0 var(--space-3); border: 1px solid var(--color-border); border-radius: var(--radius-md); background: var(--color-surface); color: var(--color-text); }
.table-wrap { overflow-x: auto; background: var(--color-surface); border: 1px solid var(--color-border); border-radius: var(--radius-lg); }
.data-table { width: 100%; min-width: 900px; border-collapse: collapse; font-size: var(--font-size-sm); }
.data-table th, .data-table td { padding: var(--space-3) var(--space-4); border-bottom: 1px solid var(--color-border); text-align: left; vertical-align: top; }
.data-table th { background: var(--color-surface-subtle); color: var(--color-text-muted); font-weight: 700; white-space: nowrap; }
.data-table tbody tr:last-child td { border-bottom: 0; }
.data-table td small, .entity-type { display: block; color: var(--color-text-muted); font-size: var(--font-size-xs); }
.action-code { display: inline-block; max-width: 180px; padding: 3px 6px; border-radius: var(--radius-sm); background: var(--color-surface-subtle); color: var(--color-primary-700); font-size: var(--font-size-xs); white-space: normal; overflow-wrap: anywhere; }
.audit-summary { max-width: 390px; color: var(--color-text-muted); line-height: 1.45; overflow-wrap: anywhere; }
.audit-details { margin-top: 6px; }
.audit-details summary { color: var(--color-primary-700); cursor: pointer; font-size: var(--font-size-xs); font-weight: 700; }
.audit-details pre { max-width: 390px; max-height: 240px; overflow: auto; margin: 6px 0 0; padding: 10px; border-radius: var(--radius-md); background: #111827; color: #e5e7eb; font-size: 11px; white-space: pre-wrap; overflow-wrap: anywhere; }
.notice-error { padding: var(--space-3) var(--space-4); border: 1px solid #fecaca; border-radius: var(--radius-md); background: #fef2f2; color: #991b1b; }
@media (max-width: 760px) { .page-header { flex-direction: column; } .filter-grid { grid-template-columns: 1fr 1fr; } .filter-grid > :nth-child(1), .filter-grid > :nth-child(2) { grid-column: 1 / -1; } }
@media (max-width: 480px) { .filter-grid { grid-template-columns: 1fr; } .filter-grid > :nth-child(1), .filter-grid > :nth-child(2) { grid-column: auto; } }
</style>
