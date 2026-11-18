import fs from 'node:fs'
import path from 'node:path'
import pg from 'pg'

// SQL is parameterized throughout. One checked-out connection owns each transaction.
export type Row = Record<string, any>
export interface Connection {
  query<T extends Row = Row>(text: string, values?: any[]): Promise<{ rows: T[] }>
}
export interface Database extends Connection {
  transaction<T>(fn: (tx: Connection) => Promise<T>): Promise<T>
  close(): Promise<void>
}

export function createDatabase(url: string): Database {
  if (!url) throw new Error('DATABASE_URL wajib diisi.')
  
  // Deteksi sertifikat CA lokal secara otomatis jika ada di direktori certs/
  const certFilePath = path.resolve(process.cwd(), 'certs/prod-ca-2021.crt')
  let ca = process.env.DATABASE_CA_CERT
  if (!ca && fs.existsSync(certFilePath)) {
    try {
      ca = fs.readFileSync(certFilePath, 'utf8')
    } catch {
      // Abaikan jika tidak terbaca
    }
  }

  let connectionString = url
  if (ca) {
    // Bersihkan parameter sslmode dan sslrootcert dari URL agar pg.Pool menggunakan opsi ssl: { ca, rejectUnauthorized: true }
    connectionString = connectionString
      .replace(/[?&]sslmode=[^&]*/g, '')
      .replace(/[?&]sslrootcert=[^&]*/g, '')
      .replace(/\?&/, '?')
      .replace(/\?$/, '')
  }

  const pool = new pg.Pool({
    connectionString,
    max: Number(process.env.PGPOOL_MAX) || (process.env.VERCEL ? 3 : 10),
    connectionTimeoutMillis: 5000,
    ...(ca ? { ssl: { ca, rejectUnauthorized: true } } : {}),
  })
  pool.on('error', () => console.error('Koneksi database terputus.'))
  return {
    query: (text, values) => pool.query(text, values),
    async transaction(fn) {
      const client = await pool.connect()
      try {
        await client.query('BEGIN')
        await client.query("SET LOCAL lock_timeout = '10s'")
        const result = await fn(client)
        await client.query('COMMIT')
        return result
      } catch (error) {
        await client.query('ROLLBACK')
        throw error
      } finally { client.release() }
    },
    close: () => pool.end(),
  }
}

let database: Database | undefined
export function useDatabase() {
  if (!process.env.DATABASE_URL) {
    if (typeof (process as any).loadEnvFile === 'function') {
      try {
        ;(process as any).loadEnvFile()
      } catch {
        try {
          ;(process as any).loadEnvFile('env')
        } catch {
          // Abaikan jika tidak ditemukan
        }
      }
    }
  }
  return database ??= createDatabase(process.env.DATABASE_URL || '')
}
export async function closeDatabase() {
  const current = database
  database = undefined
  await current?.close()
}
