<script setup lang="ts">
interface Props {
  title?: string
  message?: string
  description?: string
  retryLabel?: string
}

const props = withDefaults(defineProps<Props>(), {
  title: 'Gagal Memuat Data',
  message: 'Terjadi kendala saat mengambil data. Silakan coba kembali.',
  retryLabel: 'Coba Lagi'
})

const resolvedMessage = computed(() => props.description || props.message)

defineEmits<{
  (e: 'retry'): void
}>()
</script>

<template>
  <div class="error-state" role="alert">
    <div class="error-icon" aria-hidden="true"><AppIcon name="alert-triangle" size="32" /></div>
    <h3 class="error-title">{{ title }}</h3>
    <p class="error-message">{{ resolvedMessage }}</p>
    <div class="error-action">
      <slot name="actions">
        <BaseButton variant="secondary" size="sm" @click="$emit('retry')">
          {{ retryLabel }}
        </BaseButton>
      </slot>
    </div>
  </div>
</template>

<style scoped>
.error-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: var(--space-8) var(--space-4);
  text-align: center;
  background-color: var(--color-danger-bg);
  border: 1px solid var(--color-danger-border);
  border-radius: var(--radius-lg);
  margin: var(--space-4) 0;
}

.error-icon {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 56px;
  height: 56px;
  border-radius: var(--radius-lg);
  background-color: var(--color-surface);
  color: var(--color-danger);
  margin-bottom: var(--space-2);
}

.error-title {
  font-size: var(--font-size-md);
  font-weight: 700;
  color: var(--color-danger);
  margin-bottom: var(--space-1);
}

.error-message {
  font-size: var(--font-size-sm);
  color: var(--color-text-muted);
  max-width: 420px;
  margin-bottom: var(--space-4);
  line-height: var(--line-height-normal);
}
</style>

