<script setup lang="ts">
import { formatQuantity, formatDateTime } from '~/composables/useFormatters'
import type { PageResult } from '~/types/models'

definePageMeta({ layout: 'admin' })
const { api } = useApi()
const { products } = useProducts()
const filters = reactive({ product_id: '', type: '', from: '', to: '' })
const page = ref(1)
const limit = 15
const loading = ref(true)
const errorMessage = ref('')
const rows = ref<any[]>([])
const summary = ref<any[]>([])
const pagination = ref({ page: 1, limit, total: 0 })
const totalPages = computed(() => Math.ceil(pagination.value.total / limit) || 1)
const typeLabels: Record<string, string> = { RECEIPT: 'Penerimaan', ADJUSTMENT: 'Koreksi', RESERVE: 'Alokasi', RELEASE: 'Pelepasan', SALE: 'Penjualan' }

async function load(target = 1) {
  page.value = target; loading.value = true; errorMessage.value = ''
  try {
    const query = new URLSearchParams({ page: String(page.value), limit: String(limit) })
    for (const [key, value] of Object.entries(filters)) if (value) query.set(key, value)
    const result = await api<{ summary: any[] } & PageResult<any>>(`/reports/stock?${query}`)
    rows.value = result.items; summary.value = result.summary; pagination.value = result.pagination
  } catch (error: any) { rows.value = []; summary.value = []; errorMessage.value = error.message || 'Gagal memuat laporan stok.' }
  finally { loading.value = false }
}
function reset() { Object.assign(filters, { product_id: '', type: '', from: '', to: '' }); load(1) }
onMounted(() => load())
</script>
<template>
  <div class="report-page">
    <div class="page-header"><div><span class="page-eyebrow">PG-19 · Laporan Stok</span><h1 class="page-title"><AppIcon name="package" /> Laporan Stok</h1><p class="page-desc">Saldo perubahan stok dan rincian pergerakan dari backend.</p></div><NuxtLink to="/admin/audit-logs"><BaseButton variant="secondary" size="sm">Riwayat Audit</BaseButton></NuxtLink></div>
    <div class="filter-card"><div class="filter-grid"><select v-model="filters.product_id" class="filter-select"><option value="">Semua produk</option><option v-for="p in products" :key="p.id" :value="p.id">{{ p.name }}</option></select><select v-model="filters.type" class="filter-select"><option value="">Semua jenis</option><option v-for="(label, key) in typeLabels" :key="key" :value="key">{{ label }}</option></select><input v-model="filters.from" type="date" class="filter-select"><input v-model="filters.to" type="date" class="filter-select"><BaseButton variant="primary" size="sm" :loading="loading" @click="load(1)">Terapkan</BaseButton><BaseButton variant="ghost" size="sm" @click="reset">Reset</BaseButton></div></div>
    <div v-if="errorMessage" class="notice notice-error">{{ errorMessage }} <BaseButton variant="ghost" size="sm" @click="load(page)">Coba lagi</BaseButton></div>
    <LoadingSkeleton v-if="loading" :count="4" />
    <template v-else>
      <div class="summary-grid"><BaseCard v-for="item in summary" :key="item.product_id"><strong>{{ item.name }}</strong><span>{{ formatQuantity(item.full_change) }} penuh · {{ formatQuantity(item.empty_change) }} kosong</span><small>{{ item.movement_count }} pergerakan</small></BaseCard></div>
      <EmptyState v-if="!rows.length" title="Belum ada pergerakan" description="Tidak ada data stok sesuai filter." />
      <div v-else class="table-wrap"><table class="data-table"><thead><tr><th>Waktu</th><th>Produk</th><th>Jenis</th><th>Perubahan</th><th>Keterangan</th><th>Pelaku</th></tr></thead><tbody><tr v-for="row in rows" :key="row.id"><td>{{ formatDateTime(row.created_at) }}</td><td>{{ products.find(p => p.id === row.product_id)?.name || row.product_id }}</td><td>{{ typeLabels[row.type] || row.type }}</td><td>{{ row.full_delta }} penuh · {{ row.empty_delta }} kosong</td><td>{{ row.reason }}</td><td>{{ row.actor_name || '-' }}</td></tr></tbody></table></div>
      <PaginationNav :current-page="page" :total-pages="totalPages" :total-items="pagination.total" :page-size="limit" @update:page="load" />
    </template>
  </div>
</template>
