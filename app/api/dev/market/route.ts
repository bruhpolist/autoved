import { NextResponse } from 'next/server'
import {
  getMarketCalibrationEngineOptions,
  getMarketCalibrationPreset,
  marketCalibrationPresets,
  runMarketConvergenceMatrix,
  runMarketCalibrationTarget,
} from '@/lib/server/market/calibration'

export async function GET() {
  if (process.env.NODE_ENV === 'production') return NextResponse.json({ ok: false }, { status: 404 })
  return NextResponse.json({
    ok: true,
    presets: marketCalibrationPresets.map((preset) => ({
      ...preset,
      engines: getMarketCalibrationEngineOptions(preset),
    })),
    providerEnabled: process.env.MARKET_KUFAR_ENABLED === 'true',
  })
}

export async function POST(request: Request) {
  if (process.env.NODE_ENV === 'production') return NextResponse.json({ ok: false }, { status: 404 })
  const body = await request.json().catch(() => undefined)
  if (!isRecord(body)) return NextResponse.json({ ok: false, error: 'Invalid payload' }, { status: 400 })

  const presetId = typeof body.presetId === 'string' ? body.presetId : ''
  const preset = getMarketCalibrationPreset(presetId)
  if (!preset) return NextResponse.json({ ok: false, error: 'Unknown preset' }, { status: 400 })

  const engineVariantId = typeof body.engineVariantId === 'string' ? body.engineVariantId : undefined
  const mileageKm = typeof body.mileageKm === 'number' && Number.isFinite(body.mileageKm) && body.mileageKm >= 0
    ? Math.round(body.mileageKm)
    : undefined

  try {
    const mode = typeof body.mode === 'string' ? body.mode : 'single'
    if (mode === 'convergence') {
      const budgets = Array.isArray(body.budgets)
        ? body.budgets
          .map((value) => Number(value))
          .filter((value) => Number.isFinite(value) && value > 0 && value <= 80)
        : undefined
      const result = await runMarketConvergenceMatrix({ presetId, engineVariantId, mileageKm, budgets })
      return NextResponse.json({ ok: true, result })
    }
    const result = await runMarketCalibrationTarget({ presetId, engineVariantId, mileageKm })
    return NextResponse.json({ ok: true, result })
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Market calibration failed'
    return NextResponse.json({ ok: false, error: message }, { status: 500 })
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value && typeof value === 'object' && !Array.isArray(value))
}
