<script setup lang="ts">
import type { ReviewResult } from '~/composables/useProductFeedback'

const props = defineProps<{ productId: string; productName: string }>()

const { currentUser } = useAuth()
const { loadReviews, saveReview } = useProductFeedback()
const { showSuccess, showError } = useNotification()

const { data, pending, error, refresh } = await useAsyncData(
  () => `product-reviews-${props.productId}`,
  () => loadReviews(props.productId),
  { watch: [() => props.productId] },
)

const rating = ref(5)
const comment = ref('')
const saving = ref(false)

const isPengecer = computed(() => currentUser.value?.role === 'pengecer')
const canWrite = computed(() => !!data.value && (data.value.can_review || !!data.value.mine))
const average = computed(() => Number(data.value?.summary.average ?? 0).toFixed(1))

watch(data, (value) => {
  rating.value = value?.mine?.rating ?? 5
  comment.value = value?.mine?.comment ?? ''
}, { immediate: true })

function stars(value: number) {
  return '★'.repeat(value) + '☆'.repeat(5 - value)
}

function percent(value: number) {
  const total = data.value?.summary.total ?? 0
  return total > 0 ? `${Math.round(value / total * 100)}%` : '0%'
}

async function submit() {
  if (!currentUser.value || currentUser.value.role !== 'pengecer') {
    navigateTo('/login')
    return
  }
  saving.value = true
  try {
    await saveReview(props.productId, { rating: rating.value, comment: comment.value.trim() })
    await refresh()
    showSuccess('Ulasan Anda tersimpan dan tampil untuk pengguna lain.', 'Terima kasih')
  } catch (err: any) {
    showError(err?.message || 'Gagal menyimpan ulasan.')
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <section class="panel">
    <h2 class="panel-title">Rating &amp; Ulasan</h2>

    <div v-if="pending" class="loading-note">Memuat ulasan...</div>
    <div v-else-if="error" class="loading-note">
      Ulasan belum dapat dimuat. <BaseButton variant="ghost" size="sm" @click="refresh()">Coba lagi</BaseButton>
    </div>

    <template v-else-if="data">
      <div class="review-summary">
        <div class="average-box">
          <strong class="average-value">{{ average }}</strong>
          <span class="average-stars" :aria-label="`Rata-rata ${average} dari 5`">{{ stars(Math.round(Number(average))) }}</span>
          <span class="average-total">{{ data.summary.total }} ulasan</span>
        </div>
        <div class="distribution">
          <div v-for="star in [5, 4, 3, 2, 1]" :key="star" class="distribution-row">
            <span class="distribution-label">{{ star }} ★</span>
            <span class="distribution-track">
              <span class="distribution-fill" :style="{ width: percent(data.summary.distribution[String(star)] ?? 0) }" />
            </span>
            <span class="distribution-count">{{ data.summary.distribution[String(star)] ?? 0 }}</span>
          </div>
        </div>
      </div>

      <form v-if="canWrite" class="review-form" @submit.prevent="submit">
        <h3 class="form-title">{{ data.mine ? 'Ubah Ulasan Anda' : 'Tulis Ulasan' }}</h3>
        <div class="star-input" role="group" aria-label="Pilih rating">
          <button
            v-for="star in 5"
            :key="star"
            type="button"
            :class="['star-button', { active: rating >= star }]"
            :aria-label="`${star} bintang`"
            :aria-pressed="rating === star"
            @click="rating = star"
          >
            ★
          </button>
        </div>
        <label class="form-label" :for="`review-comment-${productId}`">Komentar (opsional)</label>
        <textarea
          :id="`review-comment-${productId}`"
          v-model="comment"
          class="form-textarea"
          rows="3"
          maxlength="1000"
          placeholder="Ceritakan pengalaman Anda dengan produk ini..."
        />
        <div class="form-footer">
          <span class="char-count">{{ comment.length }}/1000</span>
          <BaseButton type="submit" variant="primary" :loading="saving">
            {{ data.mine ? 'Perbarui Ulasan' : 'Kirim Ulasan' }}
          </BaseButton>
        </div>
      </form>

      <p v-else-if="!currentUser" class="write-note">
        <NuxtLink to="/login">Masuk</NuxtLink> sebagai pengecer untuk menulis ulasan produk ini.
      </p>
      <p v-else-if="!isPengecer" class="write-note">
        Hanya akun pengecer yang dapat menilai produk ini.
      </p>
      <p v-else class="write-note">
        Ulasan terbuka setelah pesanan berisi produk ini berstatus Selesai.
      </p>

      <div v-if="data.items.length" class="review-list">
        <article v-for="item in data.items" :key="item.id" class="review-item">
          <div class="review-head">
            <div>
              <strong class="review-name">{{ item.business_name || item.user_name }}</strong>
              <span class="review-date">{{ formatDate(item.updated_at) }}</span>
            </div>
            <span class="review-stars" :aria-label="`${item.rating} dari 5 bintang`">{{ stars(item.rating) }}</span>
          </div>
          <p v-if="item.comment" class="review-comment">{{ item.comment }}</p>
        </article>
      </div>
      <p v-else class="empty-note">Belum ada ulasan untuk {{ productName }}. Jadilah yang pertama setelah pesanan selesai.</p>
    </template>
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

.loading-note {
  font-size: var(--font-size-sm);
  color: var(--color-text-muted);
}

.review-summary {
  display: grid;
  grid-template-columns: 1fr;
  gap: var(--space-4);
  padding-bottom: var(--space-4);
  border-bottom: 1px solid var(--color-border);
}

@media (min-width: 640px) {
  .review-summary {
    grid-template-columns: 180px 1fr;
    align-items: center;
  }
}

.average-box {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 2px;
  padding: var(--space-3);
  background-color: var(--color-surface-subtle);
  border-radius: var(--radius-md);
}

.average-value {
  font-size: 36px;
  font-weight: 800;
  line-height: 1;
  color: var(--color-text);
}

.average-stars,
.review-stars {
  color: #F59E0B;
  letter-spacing: 1px;
}

.average-total {
  font-size: var(--font-size-xs);
  color: var(--color-text-muted);
}

.distribution {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.distribution-row {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  font-size: var(--font-size-xs);
  color: var(--color-text-muted);
}

.distribution-label {
  width: 32px;
  flex-shrink: 0;
}

.distribution-track {
  flex: 1;
  height: 8px;
  border-radius: var(--radius-full);
  background-color: var(--color-surface-subtle);
  overflow: hidden;
}

.distribution-fill {
  display: block;
  height: 100%;
  background-color: #F59E0B;
  border-radius: var(--radius-full);
}

.distribution-count {
  width: 24px;
  text-align: right;
  flex-shrink: 0;
}

.review-form {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
  padding: var(--space-4) 0;
  border-bottom: 1px solid var(--color-border);
}

.form-title {
  font-size: var(--font-size-base);
  font-weight: 700;
  color: var(--color-text);
  margin: 0;
}

.star-input {
  display: flex;
  gap: 4px;
}

.star-button {
  border: none;
  background: none;
  padding: 0 2px;
  font-size: 26px;
  line-height: 1;
  color: #D4D4D8;
  cursor: pointer;
}

.star-button.active {
  color: #F59E0B;
}

.form-label {
  font-size: var(--font-size-sm);
  font-weight: 600;
  color: var(--color-text);
}

.form-textarea {
  width: 100%;
  padding: 10px 12px;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  font-family: inherit;
  font-size: var(--font-size-sm);
  color: var(--color-text);
  resize: vertical;
}

.form-textarea:focus {
  outline: none;
  border-color: var(--color-primary-600);
  box-shadow: 0 0 0 3px rgba(5, 150, 105, 0.12);
}

.form-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-3);
}

.char-count {
  font-size: var(--font-size-xs);
  color: var(--color-text-subtle);
}

.write-note {
  padding: var(--space-3) 0;
  font-size: var(--font-size-sm);
  color: var(--color-text-muted);
  border-bottom: 1px solid var(--color-border);
  margin: 0;
}

.write-note a {
  color: var(--color-primary-700);
  font-weight: 600;
}

.review-list {
  display: flex;
  flex-direction: column;
}

.review-item {
  padding: var(--space-3) 0;
  border-bottom: 1px dashed var(--color-border);
}

.review-item:last-child {
  border-bottom: none;
}

.review-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: var(--space-2);
}

.review-name {
  display: block;
  font-size: var(--font-size-sm);
  color: var(--color-text);
}

.review-date {
  font-size: var(--font-size-xs);
  color: var(--color-text-subtle);
}

.review-comment {
  margin: 6px 0 0;
  font-size: var(--font-size-sm);
  color: var(--color-text-muted);
  line-height: 1.55;
  white-space: pre-line;
}

.empty-note {
  padding-top: var(--space-3);
  font-size: var(--font-size-sm);
  color: var(--color-text-muted);
  margin: 0;
}
</style>
