import { NextResponse } from 'next/server'
import { getMarketDataHealth } from '@/lib/server/market/repository'

export async function GET() {
  try {
    const health = await getMarketDataHealth()
    return NextResponse.json({
      ok: true,
      storage: health.storage,
      observationsAvailable: health.observationsAvailable,
      latestObservedAt: health.latestObservedAt,
      latestIngestionAt: health.latestIngestionAt,
    })
  } catch {
    return NextResponse.json({
      ok: true,
      storage: 'unavailable',
      observationsAvailable: false,
    })
  }
}
