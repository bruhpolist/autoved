#!/usr/bin/env node
import { readFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import pg from 'pg'

const databaseUrl = process.env.DATABASE_URL

if (!databaseUrl) {
  console.error('DATABASE_URL is required to run market store migrations')
  process.exit(1)
}

const root = dirname(dirname(fileURLToPath(import.meta.url)))
const migrationPath = join(root, 'db/migrations/001_market_store.sql')
const sql = await readFile(migrationPath, 'utf8')
const pool = new pg.Pool({ connectionString: databaseUrl, max: 1 })

try {
  await pool.query(sql)
  console.log('Market store migration completed')
} finally {
  await pool.end()
}
