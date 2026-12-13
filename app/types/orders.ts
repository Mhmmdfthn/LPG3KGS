export interface OrderStatusHistory {
  status: 'MENUNGGU_KONFIRMASI' | 'DIKONFIRMASI' | 'SELESAI' | 'DITOLAK' | 'DIBATALKAN'
  timestamp?: string
  created_at?: string
  note?: string
  reason?: string
  actor?: string
  actor_name?: string
}

export interface OrderItem {
  product_id: string
  product_name: string
  size_kg: number | null
  quantity: number
  unit_price: number
  subtotal: number
}

export type DeliveryMethod = 'DELIVERY' | 'PICKUP'
export type PreferredPaymentMethod = 'TUNAI' | 'TRANSFER' | 'BON'

export interface OrderSaleSummary {
  id: string
  number: string
  paid?: number
  balance?: number
  payment_status?: 'LUNAS' | 'BELUM_DIBAYAR' | 'DIBAYAR_SEBAGIAN'
}

export interface Order {
  id: string
  number: string
  retailer_id: string
  retailer_name: string
  retailer_contact?: string
  retailer_address?: string | null
  business_name?: string
  status: 'MENUNGGU_KONFIRMASI' | 'DIKONFIRMASI' | 'SELESAI' | 'DITOLAK' | 'DIBATALKAN'
  total: number
  items: OrderItem[]
  delivery_method: DeliveryMethod
  delivery_address?: string | null
  delivery_note?: string | null
  preferred_payment_method: PreferredPaymentMethod
  created_at: string
  rejection_reason?: string
  cancellation_reason?: string
  history?: OrderStatusHistory[]
  sale?: OrderSaleSummary | null
  sale_id?: string
  sale_number?: string
}
