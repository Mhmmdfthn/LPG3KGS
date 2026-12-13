import type { PageResult } from '~/types/models'

export type PaymentMethod = 'TUNAI' | 'TRANSFER' | 'LAINNYA'
export type PaymentStatus = 'LUNAS' | 'BELUM_DIBAYAR' | 'DIBAYAR_SEBAGIAN'
export type SaleSource = 'ORDER' | 'DIRECT'
export type SalePaymentType = 'TUNAI' | 'BON'

export interface SaleItem {
  product_id: string
  product_name: string
  quantity: number | string
  empty_returned: number | string
  unit_price: number | string
  subtotal: number | string
}

export interface PaymentRecord {
  id: string
  number: string
  sale_id?: string
  amount: number | string
  method: PaymentMethod
  note?: string | null
  paid_at: string
  created_at?: string
  actor_id?: string
  actor_name?: string
  sale_number?: string
  retailer_id?: string | null
  retailer_name?: string
  business_name?: string
  payment_status?: PaymentStatus
}

export interface Sale {
  id: string
  number: string
  order_id?: string | null
  retailer_id?: string | null
  source: SaleSource
  payment_type: SalePaymentType
  total: number | string
  paid?: number | string
  balance?: number | string
  payment_status?: PaymentStatus
  actor_id: string
  created_at: string
  order_number?: string | null
  delivery_method?: 'DELIVERY' | 'PICKUP' | null
  retailer_name?: string | null
  business_name?: string | null
  retailer_contact?: string | null
  items?: SaleItem[]
  payments?: PaymentRecord[]
}

export interface RetailerOption {
  id: string
  name: string
  business_name?: string | null
  contact?: string | null
}

export type SalePage = PageResult<Sale>
export type RetailerOptionPage = PageResult<RetailerOption>
export type PaymentPage = PageResult<PaymentRecord>

export interface SalesReportSummary {
  sale_count: number
  total_sales: string
  cumulative_payments: string
  remaining_balance: string
  cash_received_in_period: string
}

export interface SalesReport extends PageResult<Sale> {
  summary: SalesReportSummary
  timezone: string
}

export interface ReceivableReportRow {
  retailer_id: string
  name: string
  business_name?: string | null
  transaction_count: number
  principal: string
  paid: string
  balance: string
}

export interface ReceivableReport {
  summary: {
    principal: string
    paid: string
    balance: string
  }
  items: ReceivableReportRow[]
  pagination: { page: number; limit: number; total: number }
  timezone: string
}

export interface DirectSaleLinePayload {
  product_id: string
  quantity: number
  empty_returned: number
}

export interface DirectSalePayload {
  items: DirectSaleLinePayload[]
  amount_paid: number
  method: PaymentMethod
  note?: string
}

export interface PaymentPayload {
  amount: number
  method: PaymentMethod
  note?: string
  paid_at?: string
}

export interface PaymentResult {
  payment: PaymentRecord
  sale: Sale
}
