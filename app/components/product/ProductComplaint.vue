<script setup lang="ts">
const props = defineProps<{ productId: string; productName: string }>()

const { currentUser } = useAuth()
const { submitComplaint } = useProductFeedback()
const { showSuccess, showError } = useNotification()

const subject = ref('')
const message = ref('')
const saving = ref(false)
const errorMessage = ref('')

const isPengecer = computed(() => currentUser.value?.role === 'pengecer')

watch(() => props.productId, () => {
  subject.value = ''
  message.value = ''
  errorMessage.value = ''
})

async function submit() {
  errorMessage.value = ''
  if (subject.value.trim().length < 3) {
    errorMessage.value = 'Subjek minimal 3 karakter.'
    return
  }
  if (message.value.trim().length < 10) {
    errorMessage.value = 'Uraian komplain minimal 10 karakter.'
    return
  }
  saving.value = true
  try {
    await submitComplaint({
      product_id: props.productId,
      subject: subject.value.trim(),
      message: message.value.trim(),
    })
    subject.value = ''
    message.value = ''
    showSuccess('Komplain Anda tercatat dan akan ditindaklanjuti admin pangkalan.', 'Komplain Terkirim')
  } catch (err: any) {
    showError(err?.message || 'Gagal mengirim komplain.')
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <section class="panel">
    <h2 class="panel-title">Ajukan Komplain</h2>

    <template v-if="isPengecer">
      <p class="panel-lead">
        Laporkan masalah pada {{ productName }}, misalnya kualitas tabung, jumlah tidak sesuai,
        atau kendala pengambilan. Admin akan menindaklanjuti melalui akun Anda.
      </p>
      <form class="complaint-form" @submit.prevent="submit">
        <BaseInput
          v-model="subject"
          label="Subjek"
          placeholder="Contoh: Tabung penyok saat pengambilan"
          maxlength="160"
          required
        />
        <div>
          <label class="form-label" :for="`complaint-message-${productId}`">Uraian Komplain</label>
          <textarea
            :id="`complaint-message-${productId}`"
            v-model="message"
            class="form-textarea"
            rows="4"
            maxlength="2000"
            placeholder="Jelaskan kronologi dan detail kendala..."
            required
          />
          <span class="char-count">{{ message.length }}/2000</span>
        </div>
        <p v-if="errorMessage" class="error-text">{{ errorMessage }}</p>
        <div class="form-footer">
          <BaseButton type="submit" variant="primary" :loading="saving">Kirim Komplain</BaseButton>
        </div>
      </form>
      <NuxtLink to="/retailer/complaints" class="complaint-history-link">
        Lihat status dan balasan komplain
        <AppIcon name="arrow-right" size="14" />
      </NuxtLink>
    </template>

    <p v-else class="write-note">
      <template v-if="!currentUser">
        <NuxtLink to="/login">Masuk</NuxtLink> sebagai pengecer untuk mengajukan komplain.
      </template>
      <template v-else>
        Ajukan komplain hanya tersedia untuk akun pengecer.
      </template>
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

.complaint-form {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
}

.form-label {
  display: block;
  font-size: var(--font-size-sm);
  font-weight: 600;
  color: var(--color-text);
  margin-bottom: var(--space-1);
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

.char-count {
  display: block;
  margin-top: 4px;
  font-size: var(--font-size-xs);
  color: var(--color-text-subtle);
}

.error-text {
  font-size: var(--font-size-sm);
  color: var(--color-danger);
  margin: 0;
}

.form-footer {
  display: flex;
  justify-content: flex-end;
}

.write-note {
  font-size: var(--font-size-sm);
  color: var(--color-text-muted);
  margin: 0;
}

.write-note a {
  color: var(--color-primary-700);
  font-weight: 600;
}

.complaint-history-link {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  margin-top: var(--space-4);
  color: var(--color-primary-700);
  font-size: var(--font-size-sm);
  font-weight: 700;
  text-decoration: none;
}

.complaint-history-link:hover {
  text-decoration: underline;
}
</style>
