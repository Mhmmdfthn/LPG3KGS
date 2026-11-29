export interface Review {
  id: string
  rating: number
  comment: string
  created_at: string
  updated_at: string
  user_name?: string
  business_name?: string | null
}

export interface ReviewSummary {
  total: number
  average: number
  distribution: Record<string, number>
}

export interface ReviewResult {
  summary: ReviewSummary
  items: Review[]
  mine: Review | null
  can_review: boolean
}

export interface Complaint {
  id: string
  user_id: string
  product_id: string | null
  product_name: string | null
  user_name: string
  business_name: string | null
  contact: string
  subject: string
  message: string
  status: 'BARU' | 'DIPROSES' | 'SELESAI'
  admin_note: string | null
  created_at: string
  updated_at: string
}

export function useProductFeedback() {
  const { api } = useApi()

  return {
    loadReviews: (productId: string) => api<ReviewResult>(`/products/${productId}/reviews`),
    saveReview: (productId: string, body: { rating: number; comment: string }) =>
      api<Review>(`/products/${productId}/reviews`, { method: 'POST', body }),
    submitComplaint: (body: { product_id?: string; subject: string; message: string }) =>
      api<Complaint>('/complaints', { method: 'POST', body }),
    loadMyComplaints: (page = 1, limit = 20) =>
      api<{ items: Complaint[]; pagination: { page: number; limit: number; total: number } }>(
        `/complaints/my?page=${page}&limit=${limit}`,
      ),
  }
}
