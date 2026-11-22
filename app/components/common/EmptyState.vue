<script setup lang="ts">
interface Props {
  title?: string
  description?: string
  icon?: string
  actionLabel?: string
}

withDefaults(defineProps<Props>(), {
  title: 'Belum Ada Data',
  description: 'Tidak ada informasi untuk ditampilkan pada daftar ini.',
  icon: 'inbox'
})

defineEmits<{
  (e: 'action'): void
}>()
</script>

<template>
  <div class="empty-state">
    <div class="empty-icon" aria-hidden="true"><AppIcon :name="icon" size="40" /></div>
    <h3 class="empty-title">{{ title }}</h3>
    <p class="empty-description">{{ description }}</p>
    <div v-if="$slots.action || $slots.actions || actionLabel" class="empty-action">
      <slot name="action">
        <slot name="actions">
          <BaseButton v-if="actionLabel" variant="primary" @click="$emit('action')">
            {{ actionLabel }}
          </BaseButton>
        </slot>
      </slot>
    </div>
  </div>
</template>

<style scoped>
.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: var(--space-10) var(--space-4);
  text-align: center;
  background-color: var(--color-surface);
  border: 1px dashed var(--color-border);
  border-radius: var(--radius-lg);
  margin: var(--space-4) 0;
}

.empty-icon {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 64px;
  height: 64px;
  border-radius: var(--radius-lg);
  background-color: var(--color-surface-subtle);
  color: var(--color-text-subtle);
  margin-bottom: var(--space-3);
}

.empty-title {
  font-size: var(--font-size-md);
  font-weight: 700;
  color: var(--color-text);
  margin-bottom: var(--space-1);
}

.empty-description {
  font-size: var(--font-size-sm);
  color: var(--color-text-muted);
  max-width: 400px;
  line-height: var(--line-height-normal);
}

.empty-action {
  margin-top: var(--space-4);
}
</style>

