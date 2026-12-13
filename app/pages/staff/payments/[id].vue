<script setup lang="ts">
definePageMeta({
  layout: 'staff'
})

const route = useRoute()
const saleId = computed(() => String(route.params.id || ''))
</script>

<template>
  <ReceivableDetailManager role="staff" :sale-id="saleId" />
</template>
