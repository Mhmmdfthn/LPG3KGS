import type {
  DirectSalePayload,
  PaymentPayload,
  PaymentPage,
  PaymentResult,
  ReceivableReport,
  RetailerOptionPage,
  Sale,
  SalePage,
  SalesReport
} from '~/types/sales'

export interface SalesQuery {
  page?: number
  limit?: number
  q?: string
  retailer_id?: string
  product_id?: string
  from?: string
  to?: string
  source?: 'ORDER' | 'DIRECT'
  payment_type?: 'TUNAI' | 'BON'
  payment_status?: 'LUNAS' | 'BELUM_DIBAYAR' | 'DIBAYAR_SEBAGIAN'
  status?: string
}

/** Ubah filter menjadi query string; nilai kosong tidak dikirim. */
export function salesQueryString(filters: SalesQuery = {}): string {
  const params = new URLSearchParams()
  for (const [key, value] of Object.entries(filters)) {
    if (value === undefined || value === null || value === '') continue
    params.set(key, String(value))
  }
  const query = params.toString()
  return query ? `?${query}` : ''
}

export function useSalesPayments() {
  const { api } = useApi()

  function fetchSales(filters: SalesQuery = {}) {
    return api<SalePage>(`/sales${salesQueryString(filters)}`)
  }

  function fetchSaleDetail(saleId: string) {
    return api<Sale>(`/sales/${saleId}`)
  }

  function fetchReceivables(filters: SalesQuery = {}) {
    return api<SalePage>(`/receivables${salesQueryString(filters)}`)
  }

  function fetchReceivableDetail(saleId: string) {
    return api<Sale>(`/receivables/${saleId}`)
  }

  function fetchPayments(filters: SalesQuery = {}) {
    return api<PaymentPage>(`/payments${salesQueryString(filters)}`)
  }

  function fetchRetailerOptions(filters: { q?: string; page?: number; limit?: number } = {}) {
    return api<RetailerOptionPage>(`/retailers/options${salesQueryString(filters)}`)
  }

  function fetchMyTransactions(filters: SalesQuery = {}) {
    return api<SalePage>(`/my/transactions${salesQueryString(filters)}`)
  }

  function fetchMyReceivables(filters: SalesQuery = {}) {
    return api<SalePage>(`/my/receivables${salesQueryString(filters)}`)
  }

  function createDirectSale(payload: DirectSalePayload, idempotencyKey?: string) {
    return api<Sale>('/sales/direct', {
      method: 'POST',
      body: payload,
      headers: idempotencyKey ? { 'Idempotency-Key': idempotencyKey } : undefined
    })
  }

  /**
   * Catat pembayaran. Idempotency-Key dapat dipakai ulang untuk retry payload
   * yang sama agar backend tidak mencatat pembayaran ganda.
   */
  function recordSalePayment(saleId: string, payload: PaymentPayload, idempotencyKey?: string) {
    return api<PaymentResult>(`/sales/${saleId}/payments`, {
      method: 'POST',
      body: payload,
      headers: idempotencyKey ? { 'Idempotency-Key': idempotencyKey } : undefined
    })
  }

  function fetchSalesReport(filters: SalesQuery = {}) {
    return api<SalesReport>(`/reports/sales${salesQueryString(filters)}`)
  }

  function fetchReceivablesReport(filters: SalesQuery = {}) {
    return api<ReceivableReport>(`/reports/receivables${salesQueryString(filters)}`)
  }

  return {
    fetchSales,
    fetchSaleDetail,
    fetchReceivables,
    fetchReceivableDetail,
    fetchPayments,
    fetchRetailerOptions,
    fetchMyTransactions,
    fetchMyReceivables,
    createDirectSale,
    recordSalePayment,
    fetchSalesReport,
    fetchReceivablesReport
  }
}
