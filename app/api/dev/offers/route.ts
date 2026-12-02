import { NextResponse } from 'next/server'
import { runPreliminaryBuyoutSimulation } from '@/lib/domain/offers/economics'
import { moneyToMajor } from '@/lib/domain/offers/money'
import { offerSimulationPresets, buildOfferSimulationPresetInput, type OfferSimulationPresetId } from '@/lib/domain/offers/presets'
import { getExperimentalOfferPolicies } from '@/lib/domain/offers/policy'
import type { OfferMarketReference } from '@/lib/domain/offers/types'
import { marketCalibrationPresets, runMarketCalibrationTarget } from '@/lib/server/market/calibration'

export async function GET() {
  if (process.env.NODE_ENV === 'production') return NextResponse.json({ ok: false }, { status: 404 })
  return NextResponse.json({
    ok: true,
    marketPresets: marketCalibrationPresets,
    offerPresets: offerSimulationPresets,
    policies: getExperimentalOfferPolicies(),
    providerEnabled: process.env.MARKET_KUFAR_ENABLED === 'true',
  })
}

export async function POST(request: Request) {
  if (process.env.NODE_ENV === 'production') return NextResponse.json({ ok: false }, { status: 404 })
  const body = await request.json().catch(() => undefined)
  if (!isRecord(body)) return NextResponse.json({ ok: false, error: 'Invalid payload' }, { status: 400 })

  const marketPresetId = stringValue(body.marketPresetId)
  const offerPresetId = stringValue(body.offerPresetId) as OfferSimulationPresetId | undefined
  if (!marketPresetId || !offerPresetId || !offerSimulationPresets.some((preset) => preset.id === offerPresetId)) {
    return NextResponse.json({ ok: false, error: 'Unknown simulation preset' }, { status: 400 })
  }

  const mileageKm = numberValue(body.mileageKm)
  const engineVariantId = stringValue(body.engineVariantId)

  try {
    const market = await runMarketCalibrationTarget({
      presetId: marketPresetId,
      engineVariantId,
      mileageKm,
    })
    const input = buildOfferSimulationPresetInput({
      presetId: offerPresetId,
      marketReference: marketReferenceFromRun(market),
      vehicle: market.target,
      mileageKm: mileageKm ?? market.preset.mileageKm,
    })
    const simulation = runPreliminaryBuyoutSimulation(input)
    return NextResponse.json({
      ok: true,
      market,
      input,
      simulation,
      display: {
        policyNotes: input.policy.assumptionNotes ?? [],
        scenarios: simulation.scenarios.map((scenario) => ({
          scenario: scenario.scenario,
          status: scenario.status,
          resale: scenario.resaleAssumption?.proceeds ? moneyToMajor(scenario.resaleAssumption.proceeds) : undefined,
          totalCosts: scenario.totalCosts ? moneyToMajor(scenario.totalCosts) : undefined,
          riskReserve: scenario.riskReserve ? moneyToMajor(scenario.riskReserve) : undefined,
          targetContribution: scenario.targetContribution ? moneyToMajor(scenario.targetContribution) : undefined,
          maximumAcquisitionBudget: scenario.maximumAcquisitionBudget ? moneyToMajor(scenario.maximumAcquisitionBudget) : undefined,
        })),
      },
    })
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Offer simulation failed'
    return NextResponse.json({ ok: false, error: message }, { status: 500 })
  }
}

function marketReferenceFromRun(run: Awaited<ReturnType<typeof runMarketCalibrationTarget>>): OfferMarketReference {
  const valuation = run.valuation
  if (valuation.status === 'available') {
    return {
      status: 'available',
      median: { amountMinor: Math.round(valuation.median * 100), currency: 'USD' },
      range: {
        low: { amountMinor: Math.round(valuation.range.low * 100), currency: 'USD' },
        high: { amountMinor: Math.round(valuation.range.high * 100), currency: 'USD' },
      },
      confidence: valuation.confidence,
      freshness: valuation.freshness,
      comparableCount: valuation.comparableCount,
      querySpecificity: valuation.diagnostics.querySpecificity,
    }
  }
  return {
    status: 'insufficient_data',
    freshness: valuation.diagnostics.freshness,
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value && typeof value === 'object' && !Array.isArray(value))
}

function stringValue(value: unknown) {
  return typeof value === 'string' && value.trim() ? value.trim() : undefined
}

function numberValue(value: unknown) {
  const number = Number(value)
  return Number.isFinite(number) && number >= 0 && number <= 1_000_000 ? Math.round(number) : undefined
}
