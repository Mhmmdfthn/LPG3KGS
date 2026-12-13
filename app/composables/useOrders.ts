import type { Order } from '~/types/orders'
import type { Product } from '~/types/models'

export interface CartItem {
  product_id: string
  product_name: string
  /** null = aksesoris (kompor, regulator). */
  size_kg: number | null
  price: number
  quantity: number
}

export interface CompleteOrderPayload {
  returns: Array<{
    product_id: string
    empty_returned: number
  }>
  payment_type: 'TUNAI' | 'BON'
  amount_paid: number
  payment_method: 'TUNAI' | 'TRANSFER' | 'LAINNYA'
  note?: string
}

export interface SubmitOrderPayload {
  delivery_method: 'DELIVERY' | 'PICKUP'
  delivery_address?: string
  delivery_note?: string
  preferred_payment_method: 'TUNAI' | 'TRANSFER' | 'BON'
  save_address?: boolean
}

const CART_STORAGE_KEY = 'lpg3kgs_cart_v1'
const LEGACY_CART_KEY = 'lpg3kgs_mock_cart_v1'

let inflightOrders: Promise<Order[]> | null = null
let inflightCart: Promise<CartItem[]> | null = null

export function useOrders() {
  const { products, ensureLoaded } = useProducts()
  const { api } = useApi()

// --- Cart State (single reactive store) ---
  const cart = useState<CartItem[]>('lpg3kgs_cart', () => [])
  const cartLoaded = useState<boolean>('api_cart_loaded', () => false)

// --- Orders State (single reactive store) ---
  const orders = useState<Order[]>('api_orders', () => [])
  const ordersLoaded = useState<boolean>('api_orders_loaded', () => false)
  const { currentUser } = useAuth()

// --- LocalStorage synchronization (client-safe) ---
  if (import.meta.client) {
    onMounted(() => {
      try {
        const cachedCart = localStorage.getItem(CART_STORAGE_KEY) || localStorage.getItem(LEGACY_CART_KEY)
        if (cachedCart) {
          const parsed = JSON.parse(cachedCart)
          if (Array.isArray(parsed)) {
            cart.value = parsed
            saveCart()
            localStorage.removeItem(LEGACY_CART_KEY)
          }
        }
        syncCartWithProducts()
      } catch (e) {
        console.warn('[useOrders] Gagal memuat cache:', e)
      }
      if (currentUser.value?.role === 'pengecer') {
        refreshCart().catch(() => {})
      }
    })
    onMounted(() => { refreshOrders().catch(() => {}) })
    // Harga/nama/ukuran di keranjang mengikuti data produk terbaru dari server.
    watch(products, () => syncCartWithProducts())
    // Data pesanan dan keranjang tidak boleh terbawa antar sesi pengguna.
    watch(() => currentUser.value?.id, (next, previous) => {
      if (next === previous) return
      if (previous) {
        orders.value = []
        ordersLoaded.value = false
        cart.value = []
        cartLoaded.value = false
        saveCart()
      }
      if (next && currentUser.value?.role === 'pengecer') {
        refreshCart(true).catch(() => {})
        refreshOrders(true).catch(() => {})
      }
    })
  }

  /**
   * Menyelaraskan item keranjang dengan master produk terbaru supaya total
   * yang ditampilkan tidak memakai harga lama dari localStorage.
   */
  function syncCartWithProducts() {
    if (!products.value.length) return
    let changed = false
    const next: CartItem[] = cart.value.map(item => {
      const product = products.value.find(p => p.id === item.product_id)
      // Produk yang tidak lagi ada di katalog tetap ditandai agar pengguna menghapusnya sendiri.
      if (!product) return item
      if (product.name !== item.product_name || product.price !== item.price || product.size_kg !== item.size_kg) {
        changed = true
        return { ...item, product_name: product.name, price: product.price, size_kg: product.size_kg }
      }
      return item
    })
    if (changed) {
      cart.value = next
      saveCart()
    }
  }

  async function refreshCart(force = false) {
    if (currentUser.value?.role !== 'pengecer') return cart.value
    if (cartLoaded.value && !force) return cart.value
    if (inflightCart) return inflightCart
    inflightCart = api<{ items: CartItem[] }>('/cart')
      .then(result => {
        cart.value = result.items
        cartLoaded.value = true
        saveCart()
        return cart.value
      })
      .finally(() => { inflightCart = null })
    return inflightCart
  }

  async function refreshOrders(force = false) {
    if (ordersLoaded.value && !force) return orders.value
    if (inflightOrders) return inflightOrders
    inflightOrders = loadOrders().finally(() => { inflightOrders = null })
    return inflightOrders
  }

  async function loadOrders() {
    // Belum ada sesi (mis. saat hidrasi pertama): tunggu middleware mengisi user.
    if (!currentUser.value) return orders.value
    // Ukuran tabung pada item pesanan diambil dari master produk.
    await ensureLoaded().catch(() => {})
    const path = currentUser.value.role === 'pengecer' ? '/orders/my?limit=100' : '/orders?limit=100'
    const result = await api<{ items: any[] }>(path)
    orders.value = result.items.map((item: any) => ({
      ...item,
      sale: item.sale ?? null,
      sale_id: item.sale?.id,
      sale_number: item.sale?.number,
      items: (item.items || []).map((line: any) => ({ ...line, size_kg: products.value.find(p => p.id === line.product_id)?.size_kg ?? null })),
      history: (item.history || []).map((event: any) => ({ ...event, timestamp: event.created_at, note: event.reason || event.note, actor: event.actor_name || event.actor }))
    }))
    ordersLoaded.value = true
    return orders.value
  }

  async function fetchOrdersPage(filters: Record<string, string | number | undefined> = {}) {
    if (!currentUser.value) return { items: [], pagination: { page: 1, limit: 25, total: 0 } }
    await ensureLoaded().catch(() => {})
    const query = new URLSearchParams()
    for (const [key, value] of Object.entries(filters)) if (value !== undefined && value !== '') query.set(key, String(value))
    const path = currentUser.value.role === 'pengecer' ? '/orders/my' : '/orders'
    const result = await api<{ items: any[]; pagination: { page: number; limit: number; total: number } }>(`${path}?${query}`)
    const items = result.items.map((item: any) => ({ ...item, sale: item.sale ?? null, sale_id: item.sale?.id, sale_number: item.sale?.number, items: (item.items || []).map((line: any) => ({ ...line, size_kg: products.value.find(p => p.id === line.product_id)?.size_kg ?? null })), history: (item.history || []).map((event: any) => ({ ...event, timestamp: event.created_at, note: event.reason || event.note, actor: event.actor_name || event.actor })) })) as Order[]
    return { items, pagination: result.pagination }
  }

  function saveCart() {
    if (import.meta.client) {
      try {
        localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart.value))
      } catch (e) {
        console.warn('[useOrders] Gagal menyimpan cart:', e)
      }
    }
  }

// --- Cart Computations ---
  const cartCount = computed(() =>
    cart.value.reduce((total, item) => total + item.quantity, 0)
  )

  const cartTotal = computed(() =>
    cart.value.reduce((total, item) => total + item.price * item.quantity, 0)
  )

// --- Cart Actions ---
  function getProductAvailableQty(productId: string): number {
    const product = products.value.find(p => p.id === productId)
    if (product) return Number(product.available_qty || 0)
    return 0
  }

  async function addToCart(product: Pick<Product, 'id' | 'name' | 'size_kg' | 'price' | 'active'>, qty: number = 1) {
    if (!product.active) {
      throw new Error(`Produk "${product.name}" sedang nonaktif dan tidak dapat dipesan.`)
    }

    const unit = product.size_kg === null ? 'unit' : 'tabung'
    const available = getProductAvailableQty(product.id)
    if (available <= 0) {
      throw new Error(`Stok produk "${product.name}" sedang habis.`)
    }

    const existingIndex = cart.value.findIndex(item => item.product_id === product.id)
    const existingItem = existingIndex >= 0 ? cart.value[existingIndex] : undefined
    const currentQtyInCart = existingItem ? existingItem.quantity : 0
    const desiredTotalQty = currentQtyInCart + qty

    if (desiredTotalQty > available) {
      throw new Error(
        `Jumlah pesanan melebihi stok tersedia (${available} ${unit}). Di keranjang sudah ada ${currentQtyInCart} ${unit}.`
      )
    }

    if (currentUser.value?.role === 'pengecer') {
      const result = await api<{ items: CartItem[] }>('/cart/items', {
        method: 'POST',
        body: { product_id: product.id, quantity: qty }
      })
      cart.value = result.items
      cartLoaded.value = true
      saveCart()
      return
    }

    if (existingItem) {
      existingItem.quantity = desiredTotalQty
    } else {
      cart.value.push({
        product_id: product.id,
        product_name: product.name,
        size_kg: product.size_kg,
        price: product.price,
        quantity: qty
      })
    }

    saveCart()
  }

  async function updateCartQty(productId: string, newQty: number) {
    const existingIndex = cart.value.findIndex(item => item.product_id === productId)
    if (existingIndex < 0) return

    if (newQty <= 0) {
      await removeFromCart(productId)
      return
    }

    const available = getProductAvailableQty(productId)
    if (newQty > available) {
      const existingItem = cart.value[existingIndex]
      const unit = existingItem?.size_kg === null ? 'unit' : 'tabung'
      throw new Error(`Kuantitas melebihi stok tersedia (${available} ${unit}).`)
    }

    if (currentUser.value?.role === 'pengecer') {
      const result = await api<{ items: CartItem[] }>(`/cart/items/${productId}`, {
        method: 'PATCH',
        body: { quantity: newQty }
      })
      cart.value = result.items
      cartLoaded.value = true
      saveCart()
      return
    }

    const item = cart.value[existingIndex]
    if (item) {
      item.quantity = newQty
      saveCart()
    }
  }

  async function removeFromCart(productId: string) {
    if (currentUser.value?.role === 'pengecer') {
      const result = await api<{ items: CartItem[] }>(`/cart/items/${productId}`, {
        method: 'DELETE'
      })
      cart.value = result.items
      cartLoaded.value = true
      saveCart()
      return
    }
    cart.value = cart.value.filter(item => item.product_id !== productId)
    saveCart()
  }

  async function clearCart() {
    if (currentUser.value?.role === 'pengecer') {
      await api<{ items: CartItem[] }>('/cart', { method: 'DELETE' })
      cart.value = []
      cartLoaded.value = true
      saveCart()
      return
    }
    cart.value = []
    saveCart()
  }

// --- Order Actions ---
  async function createOrder(
    payload: SubmitOrderPayload,
    productIds: string[] = cart.value.map(item => item.product_id)
  ): Promise<Order> {
    const selectedProductIds = new Set(productIds)
    const itemsToOrder = cart.value.filter(item => selectedProductIds.has(item.product_id))
    if (itemsToOrder.length === 0) {
      throw new Error('Pilih minimal satu produk untuk diajukan.')
    }

    // Pastikan master produk terbaru sudah dimuat sebelum validasi stok.
    await ensureLoaded().catch(() => {})

    // Validasi stok ulang sebelum submit
    for (const item of itemsToOrder) {
      const prod = products.value.find(p => p.id === item.product_id)
      if (!prod || !prod.active) {
        throw new Error(`Produk "${item.product_name}" sedang tidak aktif dan tidak dapat dipesan.`)
      }

      const available = getProductAvailableQty(item.product_id)
      if (item.quantity > available) {
        throw new Error(
          `Stok produk "${item.product_name}" berubah. Tersedia: ${available} tabung, dalam keranjang: ${item.quantity} tabung.`
        )
      }
    }

    const order = await api<any>('/orders', {
      method: 'POST',
      body: {
        items: itemsToOrder.map(item => ({ product_id: item.product_id, quantity: item.quantity })),
        delivery_method: payload.delivery_method,
        delivery_address: payload.delivery_method === 'DELIVERY' ? payload.delivery_address?.trim() : undefined,
        delivery_note: payload.delivery_note?.trim() || undefined,
        preferred_payment_method: payload.preferred_payment_method,
        save_address: payload.delivery_method === 'DELIVERY' ? payload.save_address : undefined
      }
    })
    const newOrder = {
      ...order,
      items: (order.items || []).map((item: any) => ({ ...item, size_kg: products.value.find(p => p.id === item.product_id)?.size_kg ?? null }))
    } as Order
    orders.value.unshift(newOrder)
    cart.value = cart.value.filter(item => !selectedProductIds.has(item.product_id))
    saveCart()
    return newOrder
  }

  function getMyOrders(retailerId: string): Order[] {
    return orders.value.filter(o => o.retailer_id === retailerId)
  }

  function getOrderById(orderId: string): Order | undefined {
    return orders.value.find(o => o.id === orderId || o.number === orderId)
  }

// --- Operational Actions (Admin & Staff, PG-14/15) ---

  /**
   * Konfirmasi pesanan (MENUNGGU_KONFIRMASI -> DIKONFIRMASI).
   * Melakukan alokasi atomik ke reserved_qty seluruh item.
   */
  async function confirmOrder(orderId: string, actor: string): Promise<Order> { void actor; const result = await api<Order>(`/orders/${orderId}/confirm`, { method: 'POST', body: {} }); await refreshOrders(true); return result }

  async function rejectOrder(orderId: string, reason: string, actor: string): Promise<Order> { void actor; const result = await api<Order>(`/orders/${orderId}/reject`, { method: 'POST', body: { reason } }); await refreshOrders(true); return result }

  async function cancelOrder(orderId: string, reason: string, actor: string): Promise<Order> { void actor; const result = await api<Order>(`/orders/${orderId}/cancel`, { method: 'POST', body: { reason } }); await refreshOrders(true); return result }

  async function completeOrder(orderId: string, data: CompleteOrderPayload, actor: string): Promise<Order> {
    void actor
    const result = await api<Order>(`/orders/${orderId}/complete`, { method: 'POST', body: { returns: data.returns, payment_type: data.payment_type, amount_paid: data.amount_paid, method: data.payment_method, note: data.note } })
    await refreshOrders(true)
    return result
  }

  function resetDefaultOrders() {
    orders.value = []
    cart.value = []
    ordersLoaded.value = false
    if (import.meta.client) {
      try {
        localStorage.removeItem(CART_STORAGE_KEY)
      } catch {}
    }
  }

  return {
    cart,
    cartCount,
    cartTotal,
    orders,
    ordersLoaded,
    refreshCart,
    refreshOrders,
    fetchOrdersPage,
    addToCart,
    updateCartQty,
    removeFromCart,
    clearCart,
    syncCartWithProducts,
    createOrder,
    confirmOrder,
    rejectOrder,
    cancelOrder,
    completeOrder,
    getMyOrders,
    getOrderById,
    getProductAvailableQty,
    resetDefaultOrders
  }
}
