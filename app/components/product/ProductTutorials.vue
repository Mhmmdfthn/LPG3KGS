<script setup lang="ts">
const props = defineProps<{ sizeKg: number }>()

const isDoubleSpindle = computed(() => props.sizeKg >= 5.5)
const regulator = computed(() => isDoubleSpindle.value ? 'regulator double spindle' : 'regulator ber-SNI')

const installSteps = computed(() => [
  'Letakkan tabung tegak di permukaan rata, jauh dari kompor yang menyala dan bahan mudah terbakar.',
  `Periksa katup tabung, seal karet, dan ${regulator.value}. Jangan memakai regulator yang rusak.`,
  isDoubleSpindle.value
    ? 'Pastikan tombol regulator pada posisi tertutup, lalu pasang hingga terkunci sesuai arah tanda pada regulator.'
    : 'Tekan regulator ke katup tabung sampai tuas pengunci terkunci dan terdengar klik.',
  'Oleskan air sabun pada sambungan regulator dan katup. Tidak boleh muncul gelembung atau bau gas.',
  'Bila ada kebocoran, lepas regulator, periksa seal, lalu pasang ulang. Jangan menyalakan api.',
  'Setelah aman, nyalakan kompor dan pastikan api biru stabil.',
])

const orderSteps = [
  'Pilih ukuran tabung dan jumlah yang dibutuhkan.',
  'Klik Masukkan Keranjang atau Beli Sekarang.',
  'Buka keranjang, periksa item, lalu buat pesanan.',
  'Tunggu admin pangkalan mengonfirmasi pesanan.',
  'Datang ke pangkalan sesuai jadwal dan bawa tabung kosong untuk ditukar.',
  'Pembayaran dan serah terima dicatat petugas saat pengambilan.',
]
</script>

<template>
  <section class="panel">
    <h2 class="panel-title">Cara Pasang Tabung</h2>
    <p class="panel-lead">
      Panduan pemasangan untuk {{ formatSizeKg(sizeKg) }} dengan {{ regulator }}.
    </p>
    <ol class="steps">
      <li v-for="(step, index) in installSteps" :key="index">{{ step }}</li>
    </ol>
    <div class="warning-box">
      <AppIcon name="alert-triangle" size="18" />
      <span>
        Jangan membongkar atau memutar katup tabung, jangan memakai api untuk mencari kebocoran,
        dan jauhkan tabung dari sumber panas.
      </span>
    </div>
  </section>

  <section class="panel">
    <h2 class="panel-title">Cara Pesan</h2>
    <ol class="steps">
      <li v-for="(step, index) in orderSteps" :key="index">{{ step }}</li>
    </ol>
    <p class="panel-note">
      Pesanan hanya dapat dibuat oleh akun pengecer yang sudah disetujui admin.
    </p>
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

.panel-lead {
  font-size: var(--font-size-sm);
  color: var(--color-text-muted);
  line-height: 1.55;
  margin: 0 0 var(--space-3);
}

.steps {
  margin: 0;
  padding-left: 20px;
  display: flex;
  flex-direction: column;
  gap: 8px;
  color: var(--color-text-muted);
  font-size: var(--font-size-sm);
  line-height: 1.55;
}

.warning-box {
  display: flex;
  align-items: flex-start;
  gap: var(--space-2);
  margin-top: var(--space-4);
  padding: var(--space-3);
  border-radius: var(--radius-md);
  background-color: #FFFBEB;
  border: 1px solid #FDE68A;
  color: #92400E;
  font-size: var(--font-size-sm);
  line-height: 1.5;
}

.panel-note {
  margin: var(--space-3) 0 0;
  font-size: 11px;
  color: var(--color-text-subtle);
  line-height: 1.45;
}
</style>
