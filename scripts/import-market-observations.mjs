#!/usr/bin/env node
import { readFile } from 'node:fs/promises'

const args = process.argv.slice(2)
const dryRun = args.includes('--dry-run')
const positional = args.filter((arg) => arg !== '--dry-run')
const [filePath, endpointArg] = positional
const endpoint = endpointArg || process.env.MARKET_INGESTION_ENDPOINT || 'http://localhost:3000/api/market/observations'
const token = process.env.MARKET_INGESTION_TOKEN

if (!filePath) {
  console.error('Usage: MARKET_INGESTION_TOKEN=... npm run market:import -- ./observations.json [endpoint] [--dry-run]')
  process.exit(1)
}

if (!token) {
  console.error('MARKET_INGESTION_TOKEN is required')
  process.exit(1)
}

const body = await readFile(filePath, 'utf8')
const parsed = JSON.parse(body)
const provider = typeof parsed?.providerId === 'string' ? parsed.providerId : 'unknown'
const received = Array.isArray(parsed?.listings) ? parsed.listings.length : 0
const url = new URL(endpoint)
if (dryRun) url.searchParams.set('dryRun', '1')

const response = await fetch(url, {
  method: 'POST',
  headers: {
    'content-type': 'application/json',
    authorization: `Bearer ${token}`,
  },
  body,
})

const payload = await response.json().catch(() => undefined)
const diagnostics = payload?.diagnostics ?? {}
const result = payload?.result ?? {}
console.log(`Provider: ${diagnostics.providerId ?? provider}`)
console.log(`Received: ${diagnostics.inputCount ?? received}`)
console.log(`Accepted: ${diagnostics.acceptedCount ?? 0}`)
console.log(`Rejected: ${diagnostics.rejectedCount ?? 0}`)
console.log(`Inserted: ${result.inserted ?? 0}`)
console.log(`Updated: ${result.updated ?? 0}`)
console.log(`Dry run: ${payload?.dryRun ? 'yes' : 'no'}`)
if (Array.isArray(payload?.errors) && payload.errors.length) {
  console.log(`Errors: ${payload.errors.length}`)
  payload.errors.slice(0, 10).forEach((error) => {
    console.log(`- #${error.index}: ${error.error}`)
  })
}
if (!response.ok) process.exit(1)
