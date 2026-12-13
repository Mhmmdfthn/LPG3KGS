import { randomBytes } from 'node:crypto'
import bcrypt from 'bcryptjs'
import type { Database, Connection, Row } from '../lib/db'
import { audit, fail, hash, id, safeUser, type Actor } from '../lib/core'
import type { z } from 'zod'
import type { account } from '../lib/validation'

const dummyHash = bcrypt.hashSync('dummy-password-for-timing-only', 12)
export async function rateLimit(db: Connection, bucket: string, max: number) {
  const result = await db.query(`INSERT INTO auth_limits (bucket,attempts,reset_at) VALUES ($1,1,now()+interval '15 minutes')
    ON CONFLICT (bucket) DO UPDATE SET attempts=CASE WHEN auth_limits.reset_at<=now() THEN 1 ELSE auth_limits.attempts+1 END,
    reset_at=CASE WHEN auth_limits.reset_at<=now() THEN now()+interval '15 minutes' ELSE auth_limits.reset_at END RETURNING attempts`, [hash(bucket)])
  if (result.rows[0]!.attempts > max) fail(429, 'Terlalu banyak percobaan. Coba lagi dalam 15 menit.')
}
export async function createAccount(db: Database, data: z.infer<typeof account>, role: 'karyawan' | 'pengecer', actor: Actor | null) {
  const passwordHash = await bcrypt.hash(data.password, 12)
  return db.transaction(async tx => {
    const userId = id()
    const result = await tx.query(`INSERT INTO users (id,username,email,password_hash,name,business_name,contact,address,role,status)
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) RETURNING *`,
    [userId, data.username, data.email ?? null, passwordHash, data.name, data.business_name ?? null, data.contact, data.address ?? null, role, actor ? 'ACTIVE' : 'PENDING'])
    const user = safeUser(result.rows[0]!)
    await audit(tx, actor, actor ? 'ACCOUNT_CREATED' : 'RETAILER_REGISTERED', 'user', userId, null, user)
    return user
  })
}
async function createSession(db: Database, user: Row, hours: number, action: 'LOGIN' | 'DEMO_LOGIN') {
  const token = randomBytes(32).toString('base64url')
  const expiresAt = new Date(Date.now() + hours * 3600000).toISOString()
  await db.transaction(async tx => {
    const current = (await tx.query('SELECT status,password_hash FROM users WHERE id=$1 FOR SHARE', [user.id])).rows[0]
    if (!current || current.status !== 'ACTIVE' || current.password_hash !== user.password_hash) {
      fail(401, 'Kredensial tidak valid atau akun belum aktif.')
    }
    await tx.query('INSERT INTO sessions (token_hash,user_id,expires_at) VALUES ($1,$2,$3)', [hash(token), user.id, expiresAt])
    await audit(tx, user as Actor, action, 'user', user.id)
  })
  return { token, expires_at: expiresAt, user: safeUser(user) }
}
export async function login(db: Database, identity: string, password: string, hours: number) {
  const user = (await db.query('SELECT * FROM users WHERE username=$1 OR email=$1', [identity.toLowerCase()])).rows[0]
  const valid = await bcrypt.compare(password, user?.password_hash ?? dummyHash)
  if (!valid || user?.status !== 'ACTIVE') fail(401, 'Kredensial tidak valid atau akun belum aktif.')
  return createSession(db, user, hours, 'LOGIN')
}
export async function demoLogin(db: Database, role: 'admin' | 'karyawan' | 'pengecer', hours: number) {
  let user = (await db.query(`SELECT * FROM users WHERE role=$1 AND status='ACTIVE' ORDER BY created_at ASC LIMIT 1`, [role])).rows[0]
  if (!user) {
    const demoId = id()
    const demoPass = await bcrypt.hash('password-uji-123', 10)
    const demoData: Record<string, { username: string; name: string; business: string | null; contact: string }> = {
      admin: { username: 'demo_admin', name: 'Admin Demo', business: null, contact: '000000' },
      karyawan: { username: 'siti_karyawan', name: 'Siti Rahmawati', business: null, contact: '081200000001' },
      pengecer: { username: 'warung_sumber', name: 'Ahmad Fauzi', business: 'Toko Sumber Rejeki', contact: '081233445566' }
    }
    const d = demoData[role]
    if (d) {
      await db.query(`
        INSERT INTO users (id, username, password_hash, name, business_name, contact, role, status)
        VALUES ($1, $2, $3, $4, $5, $6, $7, 'ACTIVE')
        ON CONFLICT (username) DO UPDATE SET status = 'ACTIVE'
      `, [demoId, d.username, demoPass, d.name, d.business, d.contact, role])
      user = (await db.query(`SELECT * FROM users WHERE role=$1 AND status='ACTIVE' ORDER BY created_at ASC LIMIT 1`, [role])).rows[0]
    }
  }
  if (!user) fail(404, 'Akun aktif untuk peran tersebut tidak ditemukan.')
  return createSession(db, user, hours, 'DEMO_LOGIN')
}
export async function authenticate(db: Database, token: string) {
  const user = (await db.query(`SELECT u.* FROM sessions s JOIN users u ON u.id=s.user_id
    WHERE s.token_hash=$1 AND s.expires_at>now() AND u.status='ACTIVE'`, [hash(token)])).rows[0]
  if (!user) fail(401, 'Sesi tidak valid. Silakan masuk kembali.')
  return user
}
export async function changePassword(db: Database, actor: Actor, current: string, next: string) {
  const u = (await db.query('SELECT password_hash FROM users WHERE id=$1', [actor.id])).rows[0]!
  if (!await bcrypt.compare(current, u.password_hash)) fail(422, 'Kata sandi saat ini tidak sesuai.')
  const nextHash = await bcrypt.hash(next, 12)
  await db.transaction(async tx => {
    const locked = (await tx.query('SELECT password_hash FROM users WHERE id=$1 FOR UPDATE', [actor.id])).rows[0]!
    if (locked.password_hash !== u.password_hash) fail(409, 'Kata sandi telah berubah. Silakan masuk kembali.')
    await tx.query('UPDATE users SET password_hash=$2,updated_at=now() WHERE id=$1', [actor.id, nextHash])
    await tx.query('DELETE FROM sessions WHERE user_id=$1', [actor.id])
    await audit(tx, actor, 'PASSWORD_CHANGED', 'user', actor.id)
  })
  return { message: 'Kata sandi diubah. Silakan masuk kembali.' }
}
