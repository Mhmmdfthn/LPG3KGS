import type { Connection } from '../lib/db'
import { fail, type Actor } from '../lib/core'

export interface CartItemRow {
  product_id: string
  product_name: string
  size_kg: number | null
  price: number
  quantity: number
  active: boolean
  available_qty: number
}

export async function getCart(db: Connection, actor: Actor): Promise<{ items: CartItemRow[] }> {
  const { rows } = await db.query(
    `SELECT ci.product_id, p.name AS product_name, p.size_kg, p.price, ci.quantity, p.active,
            (i.full_qty - i.reserved_qty) AS available_qty
     FROM cart_items ci
     JOIN products p ON p.id = ci.product_id
     JOIN inventory i ON i.product_id = p.id
     WHERE ci.retailer_id = $1
     ORDER BY ci.created_at, ci.product_id`,
    [actor.id]
  )
  return {
    items: rows.map(row => ({
      product_id: row.product_id,
      product_name: row.product_name,
      size_kg: row.size_kg === null ? null : Number(row.size_kg),
      price: Number(row.price),
      quantity: Number(row.quantity),
      active: Boolean(row.active),
      available_qty: Number(row.available_qty),
    }))
  }
}

async function getProductStock(tx: Connection, productId: string) {
  const row = (await tx.query(
    `SELECT p.id, p.name, p.size_kg, p.active, i.full_qty, i.reserved_qty
     FROM products p
     JOIN inventory i ON i.product_id = p.id
     WHERE p.id = $1
     FOR SHARE`,
    [productId]
  )).rows[0]
  if (!row) fail(404, 'Produk tidak ditemukan.')
  if (!row.active) fail(409, `Produk "${row.name}" sedang nonaktif dan tidak dapat dipesan.`)
  const available = Number(row.full_qty) - Number(row.reserved_qty)
  const unit = row.size_kg === null ? 'unit' : 'tabung'
  return { row, available, unit }
}

export async function addCartItem(tx: Connection, actor: Actor, body: { product_id: string; quantity: number }) {
  const { row, available, unit } = await getProductStock(tx, body.product_id)
  if (available <= 0) fail(409, `Stok produk "${row.name}" sedang habis.`)

  const existing = (await tx.query(
    'SELECT quantity FROM cart_items WHERE retailer_id = $1 AND product_id = $2 FOR UPDATE',
    [actor.id, body.product_id]
  )).rows[0]
  const currentQty = existing ? Number(existing.quantity) : 0
  const desiredTotal = currentQty + body.quantity
  if (desiredTotal > available) {
    fail(409, `Jumlah pesanan melebihi stok tersedia (${available} ${unit}). Di keranjang sudah ada ${currentQty} ${unit}.`)
  }

  await tx.query(
    `INSERT INTO cart_items (retailer_id, product_id, quantity)
     VALUES ($1, $2, $3)
     ON CONFLICT (retailer_id, product_id)
     DO UPDATE SET quantity = EXCLUDED.quantity, updated_at = now()`,
    [actor.id, body.product_id, desiredTotal]
  )
  return getCart(tx, actor)
}

export async function setCartItemQty(tx: Connection, actor: Actor, productId: string, quantity: number) {
  if (quantity <= 0) return removeCartItem(tx, actor, productId)
  const { available, unit } = await getProductStock(tx, productId)
  if (quantity > available) {
    fail(409, `Kuantitas melebihi stok tersedia (${available} ${unit}).`)
  }

  await tx.query(
    `INSERT INTO cart_items (retailer_id, product_id, quantity)
     VALUES ($1, $2, $3)
     ON CONFLICT (retailer_id, product_id)
     DO UPDATE SET quantity = EXCLUDED.quantity, updated_at = now()`,
    [actor.id, productId, quantity]
  )
  return getCart(tx, actor)
}

export async function removeCartItem(tx: Connection, actor: Actor, productId: string) {
  await tx.query('DELETE FROM cart_items WHERE retailer_id = $1 AND product_id = $2', [actor.id, productId])
  return getCart(tx, actor)
}

export async function clearCart(tx: Connection, actor: Actor) {
  await tx.query('DELETE FROM cart_items WHERE retailer_id = $1', [actor.id])
  return { items: [] as CartItemRow[] }
}

