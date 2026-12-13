<script setup lang="ts">
import { formatQuantity, formatDate } from '~/composables/useFormatters'

definePageMeta({ layout: 'admin' })

const { products } = useProducts()
const { balances } = useInventory()
const { showSuccess } = useNotification()

// ─── Filter & Pencarian ───────────────────────────────────────────
const searchQuery = ref('')
const statusFilter = ref<'ALL' | 'ACTIVE' | 'INACTIVE' | 'LOW_STOCK'>('ALL')

interface InventoryRow {
  product_id: string
  name: string
  size_kg: number | null
  active: boolean
  minimum_stock: number
  full_qty: number
  empty_qty: number
  reserved_qty: number
  available_qty: number
  low_stock: boolean
}

const inventoryRows = computed((): InventoryRow[] => {
  return products.value.map(p => {
    const bal = balances.value.find(b => b.product_id === p.id)
    const full_qty = bal?.full_qty ?? p.full_qty ?? 0
    const empty_qty = bal?.empty_qty ?? p.empty_qty ?? 0
    const reserved_qty = bal?.reserved_qty ?? p.reserved_qty ?? 0
    const available_qty = Math.max(0, full_qty - reserved_qty)
    return {
      product_id: p.id,
      name: p.name,
      size_kg: p.size_kg,
      active: p.active,
      minimum_stock: p.minimum_stock,
      full_qty,
      empty_qty,
      reserved_qty,
      available_qty,
      low_stock: available_qty < p.minimum_stock,
    }
  })
})

const filteredRows = computed(() => {
  return inventoryRows.value.filter(row => {
    if (statusFilter.value === 'ACTIVE' && !row.active) return false
    if (statusFilter.value === 'INACTIVE' && row.active) return false
    if (statusFilter.value === 'LOW_STOCK' && !row.low_stock) return false
    if (searchQuery.value.trim()) {
      const q = searchQuery.value.trim().toLowerCase()
      return row.name.toLowerCase().includes(q)
    }
    return true
  })
})

// ─── Summary Counter ─────────────────────────────────────────────
const totalFull = computed(() => inventoryRows.value.reduce((s, r) => s + r.full_qty, 0))
const totalEmpty = computed(() => inventoryRows.value.reduce((s, r) => s + r.empty_qty, 0))
const totalAvailable = computed(() => inventoryRows.value.reduce((s, r) => s + r.available_qty, 0))
const lowStockCount = computed(() => inventoryRows.value.filter(r => r.low_stock && r.active).length)

const today = computed(() => formatDate(new Date().toISOString()))
</script>

<template>
  <div class="page-inventory">
    <!-- Page Header -->
    <div class="page-header">
      <div class="page-header-content">
        <h1 class="page-title"><AppIcon name="package" size="22" /> Ringkasan Stok</h1>
        <p class="page-desc">Saldo stok real-time per produk. Data per {{ today }}.</p>
      </div>
      <div class="page-actions">
        <NuxtLink to="/admin/inventory/receipts">
          <BaseButton variant="primary"><AppIcon name="truck" /> Catat Pasokan</BaseButton>
        </NuxtLink>
        <NuxtLink to="/admin/inventory/adjustments">
          <BaseButton variant="secondary"><AppIcon name="settings" /> Koreksi Stok</BaseButton>
        </NuxtLink>
      </div>
    </div>

    <!-- Summary Cards -->
    <div class="summary-grid">
      <div class="summary-card summary-full">
        <div class="summary-icon"><AppIcon name="circle" size="12" style="color:#059669" /></div>
        <div class="summary-body">
          <p class="summary-label">Total Stok Penuh</p>
          <p class="summary-value">{{ formatQuantity(totalFull) }}</p>
          <p class="summary-note">Tabung penuh fisik</p>
        </div>
      </div>
      <div class="summary-card summary-empty">
        <div class="summary-icon"><AppIcon name="circle" size="12" style="color:#A1A1AA" /></div>
        <div class="summary-body">
          <p class="summary-label">Total Stok Kosong</p>
          <p class="summary-value">{{ formatQuantity(totalEmpty) }}</p>
          <p class="summary-note">Tabung kosong fisik</p>
        </div>
      </div>
      <div class="summary-card summary-available">
        <div class="summary-icon"><AppIcon name="check-circle" size="20" /></div>
        <div class="summary-body">
          <p class="summary-label">Tersedia untuk Dipesan</p>
          <p class="summary-value">{{ formatQuantity(totalAvailable) }}</p>
          <p class="summary-note">Penuh − Dialokasikan</p>
        </div>
      </div>
      <div :class="['summary-card', lowStockCount > 0 ? 'summary-warning' : 'summary-ok']">
        <div class="summary-icon"><AppIcon :name="lowStockCount > 0 ? 'alert-triangle' : 'check-circle'" size="20" /></div>
        <div class="summary-body">
          <p class="summary-label">Produk Stok Rendah</p>
          <p class="summary-value">{{ lowStockCount }} produk</p>
          <p class="summary-note">Di bawah minimum</p>
        </div>
      </div>
    </div>

    <!-- Low Stock Alert -->
    <div v-if="lowStockCount > 0" class="alert-low-stock">
      <AppIcon name="alert-triangle" /> <strong>{{ lowStockCount }} produk</strong> berada di bawah ambang stok minimum. Pertimbangkan segera mencatat pasokan dari agen.
    </div>

    <!-- PRD Rule Note -->
    <div class="rule-note">
      <strong>Catatan:</strong> Stok penuh dan stok kosong adalah saldo yang berbeda dan tidak dijumlahkan.
      Stok tersedia = Stok Penuh − Dialokasikan (minimum 0). Tabung kosong bukan stok jual.
    </div>

    <!-- Filter Bar -->
    <div class="filter-bar">
      <div class="search-wrap">
        <input
          v-model="searchQuery"
          type="search"
          placeholder="Cari nama produk..."
          class="search-input"
        />
      </div>
      <div class="filter-group">
        <button
          v-for="opt in [
            { val: 'ALL', label: 'Semua' },
            { val: 'ACTIVE', label: 'Aktif' },
            { val: 'INACTIVE', label: 'Nonaktif' },
            { val: 'LOW_STOCK', label: 'Stok Rendah' }
          ]"
          :key="opt.val"
          :class="['filter-btn', { active: statusFilter === opt.val }]"
          type="button"
          @click="statusFilter = opt.val as typeof statusFilter"
        ><template v-if="opt.val === 'LOW_STOCK'"><AppIcon name="alert-triangle" /> </template>{{ opt.label }}</button>
      </div>
    </div>

    <!-- Desktop Table -->
    <div class="table-wrap hide-mobile">
      <table class="inv-table">
        <thead>
          <tr>
            <th>Produk</th>
            <th class="text-right">Stok Penuh</th>
            <th class="text-right">Stok Kosong</th>
            <th class="text-right">Dialokasikan</th>
            <th class="text-right">Tersedia</th>
            <th class="text-right">Min. Stok</th>
            <th>Status</th>
          </tr>
        </thead>
        <tbody>
          <tr v-if="filteredRows.length === 0">
            <td colspan="7" class="empty-row">
              <EmptyState
                title="Tidak ada data stok"
                description="Belum ada produk yang cocok dengan filter saat ini."
              />
            </td>
          </tr>
          <tr
            v-for="row in filteredRows"
            :key="row.product_id"
            :class="{ 'row-low-stock': row.low_stock && row.active, 'row-inactive': !row.active }"
          >
            <td>
              <div class="product-cell">
                <span class="product-name">{{ row.name }}</span>
                <span class="product-size">{{ row.size_kg === null ? 'Aksesoris' : `${row.size_kg} kg` }}</span>
              </div>
            </td>
            <td class="text-right qty-full">{{ formatQuantity(row.full_qty) }}</td>
            <td class="text-right qty-empty">{{ formatQuantity(row.empty_qty) }}</td>
            <td class="text-right qty-reserved">{{ formatQuantity(row.reserved_qty) }}</td>
            <td class="text-right">
              <span :class="['qty-available', { 'qty-low': row.low_stock && row.active }]">
                {{ formatQuantity(row.available_qty) }}
                <span v-if="row.low_stock && row.active" class="low-badge"><AppIcon name="alert-triangle" /></span>
              </span>
            </td>
            <td class="text-right qty-min">{{ formatQuantity(row.minimum_stock) }}</td>
            <td>
              <StatusBadge :status="row.active ? 'active' : 'inactive'" />
              <span v-if="!row.active" class="inactive-note">Nonaktif</span>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <!-- Mobile Card List -->
    <div class="mobile-cards hide-desktop">
      <EmptyState
        v-if="filteredRows.length === 0"
        title="Tidak ada data stok"
        description="Belum ada produk yang cocok dengan filter saat ini."
      />
      <div
        v-for="row in filteredRows"
        :key="row.product_id"
        :class="['inv-card', { 'card-low-stock': row.low_stock && row.active }]"
      >
        <div class="inv-card-header">
          <div>
            <p class="inv-card-name">{{ row.name }}</p>
            <p class="inv-card-size">{{ row.size_kg === null ? 'Aksesoris' : `${row.size_kg} kg` }}</p>
          </div>
          <StatusBadge :status="row.active ? 'active' : 'inactive'" />
        </div>
        <div class="inv-card-body">
          <div class="inv-card-row">
            <span class="inv-label">Stok Penuh</span>
            <span class="inv-val qty-full">{{ formatQuantity(row.full_qty) }}</span>
          </div>
          <div class="inv-card-row">
            <span class="inv-label">Stok Kosong</span>
            <span class="inv-val qty-empty">{{ formatQuantity(row.empty_qty) }}</span>
          </div>
          <div class="inv-card-row">
            <span class="inv-label">Dialokasikan</span>
            <span class="inv-val qty-reserved">{{ formatQuantity(row.reserved_qty) }}</span>
          </div>
          <div class="inv-card-row">
            <span class="inv-label">Tersedia</span>
            <span :class="['inv-val', 'qty-available', { 'qty-low': row.low_stock && row.active }]">
              {{ formatQuantity(row.available_qty) }}
              <span v-if="row.low_stock && row.active"> <AppIcon name="alert-triangle" /></span>
            </span>
          </div>
          <div class="inv-card-row">
            <span class="inv-label">Min. Stok</span>
            <span class="inv-val">{{ formatQuantity(row.minimum_stock) }}</span>
          </div>
        </div>
        <div v-if="row.low_stock && row.active" class="inv-card-alert">
          <AppIcon name="alert-triangle" /> Stok tersedia di bawah minimum. Segera catat pasokan.
        </div>
      </div>
    </div>

    <!-- Quick Links -->
    <div class="quick-links">
      <NuxtLink to="/admin/inventory/movements" class="quick-link">
        <AppIcon name="history" /> Riwayat Pergerakan Stok
      </NuxtLink>
      <NuxtLink to="/admin/inventory/receipts" class="quick-link">
        <AppIcon name="truck" /> Catat Pasokan Agen
      </NuxtLink>
      <NuxtLink to="/admin/inventory/adjustments" class="quick-link">
        <AppIcon name="settings" /> Koreksi Stok Fisik
      </NuxtLink>
    </div>
  </div>
</template>

<style scoped>
.page-inventory { display: flex; flex-direction: column; gap: var(--space-5); }

.page-header {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
}
.page-title { font-size: var(--font-size-2xl); font-weight: 800; color: #09090B; letter-spacing: -0.02em; margin: 0; }
.page-desc { font-size: var(--font-size-sm); color: var(--color-text-muted); margin: 0; }
.page-actions { display: flex; gap: var(--space-2); flex-wrap: wrap; }

@media (min-width: 640px) {
  .page-header { flex-direction: row; align-items: flex-start; justify-content: space-between; }
}

/* Summary Cards */
.summary-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: var(--space-3);
}
@media (min-width: 768px) {
  .summary-grid { grid-template-columns: repeat(4, 1fr); }
}

.summary-card {
  background: var(--color-surface);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
  padding: var(--space-4);
  display: flex;
  align-items: flex-start;
  gap: var(--space-3);
  box-shadow: var(--shadow-xs);
}
.summary-full { border-left: 3px solid #059669; }
.summary-empty { border-left: 3px solid var(--color-text-subtle); }
.summary-available { border-left: 3px solid #059669; }
.summary-warning { border-left: 3px solid #D97706; background: #fffbeb; }
.summary-ok { border-left: 3px solid #059669; }

.summary-icon { font-size: 20px; }
.summary-label { font-size: var(--font-size-xs); color: var(--color-text-muted); font-weight: 600; margin: 0 0 2px; }
.summary-value { font-size: var(--font-size-lg); font-weight: 700; color: var(--color-text); margin: 0 0 2px; }
.summary-note { font-size: var(--font-size-xs); color: var(--color-text-subtle); margin: 0; }

/* Alerts & Notes */
.alert-low-stock {
  background: #FEF3C7;
  border: 1px solid #FDE68A;
  border-radius: var(--radius-md);
  padding: var(--space-3) var(--space-4);
  font-size: var(--font-size-sm);
  color: #92400e;
}
.rule-note {
  background: var(--color-surface-subtle);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  padding: var(--space-3) var(--space-4);
  font-size: var(--font-size-xs);
  color: var(--color-text-muted);
}

/* Filter Bar */
.filter-bar { display: flex; flex-direction: column; gap: var(--space-2); }
@media (min-width: 640px) { .filter-bar { flex-direction: row; align-items: center; justify-content: space-between; } }
.search-wrap { flex: 1 1 auto; max-width: 320px; }
.search-input {
  width: 100%;
  padding: 8px 12px;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-full);
  font-size: var(--font-size-sm);
  outline: none;
  background: var(--color-surface);
  transition: all var(--transition-fast);
}
.search-input:focus { border-color: #059669; box-shadow: 0 0 0 3px rgba(5, 150, 105, 0.15); }
.filter-group { display: flex; gap: var(--space-1); flex-wrap: wrap; }
.filter-btn {
  padding: 6px 14px;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-full);
  font-size: var(--font-size-xs);
  font-weight: 600;
  cursor: pointer;
  background: var(--color-surface);
  color: var(--color-text-muted);
  transition: all var(--transition-fast);
}
.filter-btn:hover { border-color: #059669; color: #059669; }
.filter-btn.active { background: #059669; color: #fff; border-color: #059669; box-shadow: 0 1px 3px rgba(5, 150, 105, 0.25); }

/* Desktop Table */
.table-wrap {
  background: var(--color-surface);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
  overflow: hidden;
}
.inv-table { width: 100%; border-collapse: collapse; font-size: var(--font-size-sm); }
.inv-table th {
  background: var(--color-surface-subtle);
  padding: var(--space-3) var(--space-4);
  text-align: left;
  font-size: var(--font-size-xs);
  font-weight: 700;
  color: var(--color-text-subtle);
  text-transform: uppercase;
  letter-spacing: 0.04em;
  border-bottom: 1px solid var(--color-border);
}
.inv-table td {
  padding: var(--space-3) var(--space-4);
  border-bottom: 1px solid var(--color-border);
  vertical-align: middle;
}
.inv-table tr:last-child td { border-bottom: none; }
.inv-table tr.row-low-stock { background: #fffbeb; }
.inv-table tr.row-inactive { opacity: 0.6; }
.inv-table tr:hover:not(.row-inactive) { background: var(--color-surface-subtle); }
.text-right { text-align: right; }

.product-cell { display: flex; flex-direction: column; gap: 2px; }
.product-name { font-weight: 600; color: var(--color-text); }
.product-size { font-size: var(--font-size-xs); color: var(--color-text-muted); }
.inactive-note { font-size: var(--font-size-xs); color: var(--color-text-muted); margin-left: 4px; }

.qty-full { color: #059669; font-weight: 600; }
.qty-empty { color: var(--color-text-subtle); }
.qty-reserved { color: #D97706; }
.qty-available { font-weight: 700; color: #059669; }
.qty-low { color: var(--color-danger) !important; }
.qty-min { color: var(--color-text-muted); }
.low-badge { margin-left: 4px; }
.empty-row { padding: 0 !important; }

/* Mobile Cards */
.mobile-cards { display: flex; flex-direction: column; gap: var(--space-3); }
.inv-card {
  background: var(--color-surface);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
  overflow: hidden;
}
.card-low-stock { border-left: 3px solid #D97706; }
.inv-card-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  padding: var(--space-3) var(--space-4);
  border-bottom: 1px solid var(--color-border);
  background: var(--color-surface-subtle);
}
.inv-card-name { font-weight: 700; font-size: var(--font-size-sm); color: var(--color-text); margin: 0; }
.inv-card-size { font-size: var(--font-size-xs); color: var(--color-text-muted); margin: 2px 0 0; }
.inv-card-body { padding: var(--space-3) var(--space-4); display: flex; flex-direction: column; gap: var(--space-2); }
.inv-card-row { display: flex; justify-content: space-between; align-items: center; }
.inv-label { font-size: var(--font-size-xs); color: var(--color-text-muted); font-weight: 500; }
.inv-val { font-size: var(--font-size-sm); font-weight: 600; color: var(--color-text); }
.inv-card-alert {
  background: #FEF3C7;
  padding: var(--space-2) var(--space-4);
  font-size: var(--font-size-xs);
  color: #92400e;
  border-top: 1px solid #fde68a;
}

/* Visibility helpers */
.hide-mobile { display: none; }
.hide-desktop { display: flex; flex-direction: column; }
@media (min-width: 768px) {
  .hide-mobile { display: block; }
  .hide-desktop { display: none; }
}

/* Quick Links */
.quick-links { display: flex; gap: var(--space-3); flex-wrap: wrap; padding-top: var(--space-2); border-top: 1px solid var(--color-border); }
.quick-link {
  font-size: var(--font-size-sm);
  color: #059669;
  text-decoration: none;
  font-weight: 600;
}
.quick-link:hover { color: #047857; text-decoration: underline; }
</style>

