<script setup lang="ts">
const props = defineProps<{ title: string }>()

const { showSuccess, showError } = useNotification()

async function share() {
  const url = window.location.href
  if (navigator.share) {
    try {
      await navigator.share({ title: props.title, url })
    } catch (error) {
      if ((error as DOMException)?.name !== 'AbortError') showError('Gagal membagikan tautan produk.')
    }
    return
  }
  try {
    await navigator.clipboard.writeText(url)
    showSuccess('Tautan produk disalin ke clipboard.', 'Tautan Dibagikan')
  } catch {
    showError('Tautan tidak dapat disalin. Salin dari bilah alamat browser.')
  }
}
</script>

<template>
  <BaseButton variant="ghost" size="sm" @click="share">
    <AppIcon name="share" size="14" /> Bagikan
  </BaseButton>
</template>
