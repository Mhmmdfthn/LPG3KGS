<script setup lang="ts">
definePageMeta({
  layout: 'admin'
})

const route = useRoute()
const saleId = computed(() => String(route.params.id || ''))
</script>

<template>
  <ReceivableDetailManager role="admin" :sale-id="saleId" />
</template>
