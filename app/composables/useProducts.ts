import type { Product, PageResult } from '~/types/models'

export interface CreateProductPayload { name: string; size_kg: number | null; price: number; minimum_stock: number; active: boolean; image_url?: string | null }
export type UpdateProductPayload = Partial<CreateProductPayload>

let inflightRefresh: Promise<Product[]> | null = null

export function useProducts() {
  const { api } = useApi()
  const products = useState<Product[]>('api_products', () => [])
  const loaded = useState<boolean>('api_products_loaded', () => false)

  async function refresh() {
    const result = await api<PageResult<Product>>('/products?limit=100')
    products.value = result.items.map(product => ({ ...product, size_kg: product.size_kg === null ? null : Number(product.size_kg) }))
    loaded.value = true
    return products.value
  }

  /**
   * Memastikan daftar produk sudah dimuat, tanpa memicu request ganda
   * saat beberapa komponen memanggilnya bersamaan.
   */
  async function ensureLoaded(force = false): Promise<Product[]> {
    if (loaded.value && !force) return products.value
    if (!inflightRefresh) {
      inflightRefresh = refresh().finally(() => { inflightRefresh = null })
    }
    return inflightRefresh
  }
  async function addProduct(payload: CreateProductPayload) {
    const product = await api<Product>('/products', { method: 'POST', body: payload })
    await refresh()
    return product
  }
  async function updateProduct(id: string, payload: UpdateProductPayload) {
    const product = await api<Product>(`/products/${id}`, { method: 'PATCH', body: payload })
    await refresh()
    return product
  }
  async function toggleProductStatus(id: string) {
    const product = products.value.find(item => item.id === id)
    if (!product) throw new Error('Produk tidak ditemukan.')
    return updateProduct(id, { active: !product.active })
  }
  if (import.meta.client) onMounted(() => { if (!loaded.value) ensureLoaded().catch(() => {}) })
  return { products, loaded, refresh, ensureLoaded, addProduct, updateProduct, toggleProductStatus }
}
