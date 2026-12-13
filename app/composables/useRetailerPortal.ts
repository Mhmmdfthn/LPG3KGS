export type CatalogSizeFilter = 'ALL' | '3' | '5.5' | '12' | 'aksesoris'
export type CatalogSortBy = 'default' | 'stock-desc' | 'price-asc' | 'price-desc'

/**
 * State terpadu untuk navigasi header portal pengecer, pencarian katalog,
 * filter varian tabung, dan ringkasan badge pesanan/komplain aktif.
 */
export function useRetailerPortal() {
  const route = useRoute()
  const { currentUser } = useAuth()
  const { orders, ordersLoaded, refreshOrders } = useOrders()
  const { loadMyComplaints } = useProductFeedback()

  const searchQuery = useState<string>('retailer_portal_search', () => '')
  const sizeFilter = useState<CatalogSizeFilter>('retailer_portal_size', () => 'ALL')
  const sortBy = useState<CatalogSortBy>('retailer_portal_sort', () => 'default')
  const openComplaintsCount = useState<number>('retailer_portal_complaints_count', () => 0)
  const complaintsBadgeLoaded = useState<boolean>('retailer_portal_complaints_loaded', () => false)

  const activeOrdersCount = computed(() => {
    if (!currentUser.value || currentUser.value.role !== 'pengecer') return 0
    return orders.value.filter(
      o => o.retailer_id === currentUser.value!.id &&
        (o.status === 'MENUNGGU_KONFIRMASI' || o.status === 'DIKONFIRMASI')
    ).length
  })

  async function refreshPortalBadges(force = false) {
    if (!currentUser.value || currentUser.value.role !== 'pengecer') {
      openComplaintsCount.value = 0
      complaintsBadgeLoaded.value = false
      return
    }

    if (force || !ordersLoaded.value) {
      refreshOrders(force).catch(() => {})
    }

    if (complaintsBadgeLoaded.value && !force) return
    try {
      const result = await loadMyComplaints(1, 50)
      openComplaintsCount.value = result.items.filter(item => item.status !== 'SELESAI').length
      complaintsBadgeLoaded.value = true
    } catch {
      // Abaikan kegagalan badge sekunder agar alur katalog tetap berjalan normal
    }
  }

  function resetPortalBadges() {
    openComplaintsCount.value = 0
    complaintsBadgeLoaded.value = false
  }

  function scrollToCatalogSection() {
    if (!import.meta.client) return
    nextTick(() => {
      const target = document.getElementById('catalog-section')
      if (target) {
        target.scrollIntoView({ behavior: 'smooth', block: 'start' })
      }
    })
  }

  async function applyHeaderCategory(size: CatalogSizeFilter) {
    sizeFilter.value = size
    if (route.path !== '/retailer/catalog') {
      await navigateTo('/retailer/catalog')
      setTimeout(scrollToCatalogSection, 120)
      return
    }
    scrollToCatalogSection()
  }

  async function submitHeaderSearch() {
    if (route.path !== '/retailer/catalog') {
      await navigateTo('/retailer/catalog')
      setTimeout(scrollToCatalogSection, 120)
      return
    }
    scrollToCatalogSection()
  }

  async function resetAndGoCatalog() {
    searchQuery.value = ''
    sizeFilter.value = 'ALL'
    sortBy.value = 'default'
    if (route.path !== '/retailer/catalog') {
      await navigateTo('/retailer/catalog')
      return
    }
    if (import.meta.client) {
      window.scrollTo({ top: 0, behavior: 'smooth' })
    }
  }

  return {
    searchQuery,
    sizeFilter,
    sortBy,
    activeOrdersCount,
    openComplaintsCount,
    refreshPortalBadges,
    resetPortalBadges,
    applyHeaderCategory,
    submitHeaderSearch,
    resetAndGoCatalog,
    scrollToCatalogSection,
  }
}
