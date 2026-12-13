<script setup lang="ts">
import type { Product } from '~/types/models'
import type { ProductVisual } from '~/composables/useProductVisuals'

const props = defineProps<{
  product: Product
  visual: ProductVisual
  available: number
  statusLabel: string
}>()

const isAccessory = computed(() => props.product.size_kg === null)
const unitLabel = computed(() => isAccessory.value ? 'unit' : 'tabung')
</script>

<template>
  <section class="panel">
    <h2 class="panel-title">Spesifikasi Produk</h2>
    <dl class="spec-grid">
      <div class="spec-item"><dt>Kategori</dt><dd>{{ visual.category }}</dd></div>
      <div class="spec-item"><dt>Ukuran</dt><dd>{{ isAccessory ? 'Aksesoris' : formatSizeKg(product.size_kg) }}</dd></div>
      <div class="spec-item"><dt>Harga Satuan</dt><dd>{{ formatRupiah(product.price) }} / {{ unitLabel }}</dd></div>
      <div class="spec-item"><dt>Satuan</dt><dd>{{ isAccessory ? 'Unit' : 'Tabung' }}</dd></div>
      <div class="spec-item"><dt>Status Stok</dt><dd>{{ statusLabel }}</dd></div>
      <div class="spec-item"><dt>Stok Tersedia</dt><dd>{{ formatQuantity(available) }} {{ unitLabel }}</dd></div>
      <div class="spec-item"><dt>Pengambilan</dt><dd>Ambil di pangkalan</dd></div>
      <div class="spec-item"><dt>Jadwal Pasokan</dt><dd>Rabu &amp; Sabtu</dd></div>
    </dl>
  </section>
</template>

<style scoped>
.panel {
  padding: var(--space-5);
  background: #fff;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-xl);
  box-shadow: var(--shadow-xs);
}

.panel-title {
  font-size: var(--font-size-lg);
  font-weight: 800;
  color: var(--color-text);
  padding-bottom: var(--space-3);
  border-bottom: 1px solid var(--color-border);
  margin: 0 0 var(--space-3);
}

.spec-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0 var(--space-6);
}

.spec-item {
  display: flex;
  justify-content: space-between;
  gap: var(--space-3);
  padding: 8px 0;
  border-bottom: 1px dashed var(--color-border);
}

.spec-item dt {
  color: var(--color-text-muted);
  font-size: var(--font-size-sm);
}

.spec-item dd {
  color: var(--color-text);
  font-size: var(--font-size-sm);
  font-weight: 700;
  text-align: right;
  margin: 0;
}

@media (max-width: 640px) {
  .spec-grid {
    grid-template-columns: 1fr;
  }
}
</style>
