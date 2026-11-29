<script setup lang="ts">
definePageMeta({ layout: false })

const props = defineProps<{ error: { statusCode: number; statusMessage?: string; message?: string } }>()

const title = computed(() => {
  if (props.error.statusCode === 404) return 'Halaman Tidak Ditemukan'
  if (props.error.statusCode === 403) return 'Akses Ditolak'
  if (props.error.statusCode === 500) return 'Kesalahan Server'
  return 'Terjadi Kesalahan'
})

const description = computed(() => {
  if (props.error.statusCode === 404) return 'Halaman yang Anda cari tidak tersedia atau sudah dipindahkan.'
  if (props.error.statusCode === 403) return 'Anda tidak memiliki akses ke halaman ini.'
  return props.error.message || 'Maaf, terjadi kesalahan yang tidak terduga.'
})

function handleBack() {
  clearError({ redirect: '/' })
}
</script>

<template>
  <div class="error-page">
    <div class="error-container">
      <span class="error-code">{{ error.statusCode }}</span>
      <h1 class="error-title">{{ title }}</h1>
      <p class="error-desc">{{ description }}</p>
      <button type="button" class="error-btn" @click="handleBack">
        Kembali ke Beranda
      </button>
    </div>
  </div>
</template>

<style scoped>
.error-page {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 24px;
  background-color: var(--color-bg, #FAFAFA);
  font-family: 'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
}

.error-container {
  text-align: center;
  max-width: 400px;
}

.error-code {
  display: block;
  font-size: 72px;
  font-weight: 800;
  color: #E4E4E7;
  line-height: 1;
  letter-spacing: -0.04em;
  margin-bottom: 8px;
}

.error-title {
  font-size: 22px;
  font-weight: 800;
  color: #09090B;
  letter-spacing: -0.02em;
  margin-bottom: 8px;
}

.error-desc {
  font-size: 14px;
  color: #71717A;
  line-height: 1.5;
  margin-bottom: 24px;
}

.error-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 10px 22px;
  font-size: 14px;
  font-weight: 600;
  background-color: #059669;
  color: #ffffff;
  border: none;
  border-radius: 10px;
  cursor: pointer;
  transition: background-color 150ms ease;
  min-height: 42px;
}

.error-btn:hover {
  background-color: #047857;
}
</style>
