import type { Connection } from '../lib/db'
import { audit, fail, id, one, type Actor } from '../lib/core'
import type { Filters } from '../lib/validation'
import { dates, page, Where } from './queries'

type ReviewInput = { rating: number; comment: string }
type ComplaintInput = { product_id?: string; subject: string; message: string }
type ComplaintUpdate = { status: 'BARU' | 'DIPROSES' | 'SELESAI'; note?: string }

async function eligible(db: Connection, userId: string, productId: string) {
  return (await db.query(
    `SELECT 1 FROM orders o JOIN order_items oi ON oi.order_id=o.id
     WHERE o.retailer_id=$1 AND o.status='SELESAI' AND oi.product_id=$2 LIMIT 1`,
    [userId, productId]
  )).rows.length > 0
}

export async function productReviews(db: Connection, productId: string, actor?: Actor) {
  await one(db, 'SELECT id FROM products WHERE id=$1', [productId])
  const summary = (await db.query(
    `SELECT count(*)::integer AS total, COALESCE(round(avg(rating)::numeric,1),0)::float8 AS average
     FROM product_reviews WHERE product_id=$1`,
    [productId]
  )).rows[0]!
  const rows = (await db.query(
    'SELECT rating,count(*)::integer AS total FROM product_reviews WHERE product_id=$1 GROUP BY rating',
    [productId]
  )).rows
  const distribution: Record<string, number> = {}
  for (const rating of [1, 2, 3, 4, 5]) {
    distribution[String(rating)] = Number(rows.find(row => Number(row.rating) === rating)?.total ?? 0)
  }
  const items = (await db.query(
    `SELECT r.id,r.rating,r.comment,r.created_at,r.updated_at,u.name AS user_name,u.business_name
     FROM product_reviews r JOIN users u ON u.id=r.user_id
     WHERE r.product_id=$1 ORDER BY r.updated_at DESC,r.id LIMIT 50`,
    [productId]
  )).rows
  const mine = actor
    ? (await db.query(
      'SELECT id,rating,comment,created_at,updated_at FROM product_reviews WHERE product_id=$1 AND user_id=$2',
      [productId, actor.id]
    )).rows[0] ?? null
    : null
  const canReview = !!actor && actor.role === 'pengecer' && await eligible(db, actor.id, productId)
  return {
    summary: { total: Number(summary.total), average: Number(summary.average), distribution },
    items,
    mine,
    can_review: canReview,
  }
}

export async function saveReview(tx: Connection, actor: Actor, productId: string, input: ReviewInput) {
  await one(tx, 'SELECT id FROM products WHERE id=$1', [productId])
  if (!await eligible(tx, actor.id, productId)) {
    fail(403, 'Ulasan hanya dapat diberikan setelah pesanan berisi produk ini berstatus Selesai.')
  }
  const review = (await tx.query(
    `INSERT INTO product_reviews (id,product_id,user_id,rating,comment) VALUES ($1,$2,$3,$4,$5)
     ON CONFLICT (user_id,product_id) DO UPDATE SET rating=EXCLUDED.rating,comment=EXCLUDED.comment,updated_at=now()
     RETURNING *`,
    [id(), productId, actor.id, input.rating, input.comment]
  )).rows[0]!
  await audit(tx, actor, 'REVIEW_SAVE', 'product_review', review.id, null,
    { product_id: productId, rating: input.rating, comment: input.comment })
  return review
}

export async function createComplaint(tx: Connection, actor: Actor, input: ComplaintInput) {
  if (input.product_id) await one(tx, 'SELECT id FROM products WHERE id=$1', [input.product_id])
  const complaint = (await tx.query(
    `INSERT INTO complaints (id,user_id,product_id,subject,message) VALUES ($1,$2,$3,$4,$5) RETURNING *`,
    [id(), actor.id, input.product_id ?? null, input.subject, input.message]
  )).rows[0]!
  await audit(tx, actor, 'COMPLAINT_CREATE', 'complaint', complaint.id, null,
    { product_id: input.product_id ?? null, subject: input.subject })
  return complaint
}

export async function complaints(db: Connection, filters: Filters, actor?: Actor) {
  const where = dates(new Where(), filters, 'c.created_at')
  if (actor) where.add('c.user_id=?', actor.id)
  if (filters.status) where.add('c.status=?', filters.status)
  if (filters.q) where.add('(c.subject ILIKE ? OR c.message ILIKE ? OR u.name ILIKE ?)', '%' + filters.q + '%')
  return page(db,
    'c.*,u.name AS user_name,u.business_name,u.contact,p.name AS product_name',
    'FROM complaints c JOIN users u ON u.id=c.user_id LEFT JOIN products p ON p.id=c.product_id',
    where, 'c.created_at DESC,c.id', filters)
}

export async function updateComplaint(tx: Connection, actor: Actor, complaintId: string, input: ComplaintUpdate) {
  const before = await one(tx, 'SELECT * FROM complaints WHERE id=$1 FOR UPDATE', [complaintId])
  const complaint = (await tx.query(
    'UPDATE complaints SET status=$2,admin_note=$3,updated_at=now() WHERE id=$1 RETURNING *',
    [complaintId, input.status, input.note ?? before.admin_note]
  )).rows[0]!
  await audit(tx, actor, 'COMPLAINT_UPDATE', 'complaint', complaintId,
    { status: before.status, admin_note: before.admin_note },
    { status: complaint.status, admin_note: complaint.admin_note })
  return complaint
}
