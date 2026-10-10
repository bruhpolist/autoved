"use client";

import { useEffect, useRef, useState, type ReactNode, type RefObject } from 'react'
import CustomSelect from '@/components/CustomSelect'
import LeadModal from '@/components/leads/LeadModal'
import SearchCombobox from '@/components/ui/SearchCombobox'
import { useDebounce } from '@/hooks/useDebounce'
import { createSellLeadSnapshot } from '@/lib/domain/leads/snapshots'
import type { SellLeadSnapshot } from '@/lib/domain/leads/types'
import { buildVehicleMarketQuery } from '@/lib/domain/market/query'
import { createNoProviderMarketValuation } from '@/lib/domain/market/valuation'
import { evaluateOfferReadiness } from '@/lib/domain/offers/readiness'
import type { OfferReadinessResult } from '@/lib/domain/offers/types'
import type { LeadMarketValuation } from '@/lib/domain/valuation/types'
import { formatMileageKm, parseMileageKm } from '@/lib/domain/sell/formatters'
import {
  accidentHistoryOptions,
  bodyConditionOptions,
  documentsStatusOptions,
  formatAccidentHistory,
  formatBodyCondition,
  formatDocumentsStatus,
  formatMechanicalCondition,
  formatSellerIntent,
  mechanicalConditionOptions,
  sellerIntentOptions,
} from '@/lib/domain/sell/options'
import {
  resetSellerVehicleAfterGenerationChange,
  resetSellerVehicleAfterMakeChange,
  resetSellerVehicleAfterModelChange,
  resetSellerVehicleAfterYearChange,
} from '@/lib/domain/sell/state'
import type {
  SellerAccidentHistory,
  SellerBodyCondition,
  SellerDocumentsStatus,
  SellerIntentType,
  SellerMechanicalCondition,
  SellerVehicleSelectionState,
} from '@/lib/domain/sell/types'
import { evaluateSellerValuationReadiness } from '@/lib/domain/valuation/evaluate'
import {
  findVehicleEngineVariant,
  formatEngineVariant,
  formatGenerationLabel,
  getVehicleEngineVariants,
  getVehicleGenerations,
  getVehicleMake,
  getVehicleModel,
  getVehicleYears,
  mapEngineDrivetrain,
  searchVehicleEngineVariants,
  searchVehicleMakes,
  searchVehicleModels,
} from '@/lib/domain/vehicles/taxonomy/repository'
import type { VehicleMakeDetail } from '@/lib/domain/vehicles/taxonomy/types'

const TAXONOMY_SEARCH_LIMIT = 5000

const manualFuelOptions = [
  { value: '', label: 'Не указано' },
  { value: 'gasoline', label: 'Бензин' },
  { value: 'diesel', label: 'Дизель' },
  { value: 'hybrid', label: 'Гибрид' },
  { value: 'electric', label: 'Электро' },
]

const manualVolumeOptions = [
  { value: '', label: 'Не указано' },
  { value: '1000', label: '1,0 л' },
  { value: '1500', label: '1,5 л' },
  { value: '1600', label: '1,6 л' },
  { value: '2000', label: '2,0 л' },
  { value: '2500', label: '2,5 л' },
  { value: '3000', label: '3,0 л' },
]

const drivetrainOptions = [
  { value: '', label: 'Не указано' },
  { value: 'front', label: 'Передний' },
  { value: 'rear', label: 'Задний' },
  { value: 'all', label: 'Полный' },
]

const transmissionOptions = [
  { value: '', label: 'Не указано' },
  { value: 'automatic', label: 'Автомат' },
  { value: 'manual', label: 'Механика' },
  { value: 'robot', label: 'Робот' },
  { value: 'cvt', label: 'Вариатор' },
]

export default function SellCarPage() {
  const [vehicleState, setVehicleState] = useState<SellerVehicleSelectionState>({
    makeId: '',
    makeQuery: '',
    modelId: '',
    modelQuery: '',
    year: '',
    generationId: '',
    engineVariantId: '',
    engineQuery: '',
    manualVehicleConfiguration: false,
  })
  const [makeDetail, setMakeDetail] = useState<VehicleMakeDetail | undefined>()
  const [mileage, setMileage] = useState('')
  const [mechanicalCondition, setMechanicalCondition] = useState<SellerMechanicalCondition | ''>('')
  const [bodyCondition, setBodyCondition] = useState<SellerBodyCondition | ''>('')
  const [seriousAccidentHistory, setSeriousAccidentHistory] = useState<SellerAccidentHistory | ''>('')
  const [documentsStatus, setDocumentsStatus] = useState<SellerDocumentsStatus | ''>('')
  const [sellerIntent, setSellerIntent] = useState<SellerIntentType>('sell')
  const [desiredVehicleText, setDesiredVehicleText] = useState('')
  const [comment, setComment] = useState('')
  const [manualFuelType, setManualFuelType] = useState('')
  const [manualEngineCapacityCc, setManualEngineCapacityCc] = useState('')
  const [manualDrivetrain, setManualDrivetrain] = useState('')
  const [manualTransmission, setManualTransmission] = useState('')
  const [leadSnapshot, setLeadSnapshot] = useState<SellLeadSnapshot | undefined>()
  const [marketState, setMarketState] = useState<
    | { status: 'idle' }
    | { status: 'loading' }
    | { status: 'ready'; valuation: LeadMarketValuation }
    | { status: 'error' }
  >({ status: 'idle' })
  const leadButtonRef = useRef<HTMLButtonElement>(null)
  const marketRequestRef = useRef(0)

  const selectedMake = getVehicleMake(vehicleState.makeId)
  const selectedModel = getVehicleModel(makeDetail, vehicleState.modelId)
  const selectedYear = Number(vehicleState.year) || undefined
  const makeDetailLoading = Boolean(vehicleState.makeId && !makeDetail)
  const debouncedMakeQuery = useDebounce(vehicleState.makeQuery, 250)
  const debouncedModelQuery = useDebounce(vehicleState.modelQuery, 250)
  const debouncedEngineQuery = useDebounce(vehicleState.engineQuery, 250)

  const makeOptions = searchVehicleMakes(debouncedMakeQuery, { limit: TAXONOMY_SEARCH_LIMIT }).map((make) => ({ value: make.id, label: make.name }))
  const modelOptions = makeDetail
    ? searchVehicleModels(makeDetail, debouncedModelQuery, { limit: TAXONOMY_SEARCH_LIMIT }).map((model) => ({ value: model.id, label: model.name }))
    : []
  const yearOptions = getVehicleYears(makeDetail, vehicleState.modelId).map((year) => ({ value: String(year), label: String(year) }))
  const matchingGenerations = getVehicleGenerations(makeDetail, vehicleState.modelId, selectedYear)
  const selectedGeneration = vehicleState.generationId
    ? matchingGenerations.find((generation) => generation.id === vehicleState.generationId)
    : matchingGenerations.length === 1 ? matchingGenerations[0] : undefined
  const generationOptions = matchingGenerations.map((generation) => ({ value: generation.id, label: formatGenerationLabel(generation) }))
  const engineVariants = getVehicleEngineVariants(makeDetail, vehicleState.modelId, selectedYear, selectedGeneration?.id)
  const selectedEngineVariant = findVehicleEngineVariant(engineVariants, vehicleState.engineVariantId)
  const engineOptions = searchVehicleEngineVariants(engineVariants, debouncedEngineQuery, { limit: TAXONOMY_SEARCH_LIMIT }).map((engine) => ({ value: engine.id, label: formatEngineVariant(engine) }))
  const showGenerationSelect = Boolean(vehicleState.modelId && selectedYear && matchingGenerations.length > 1)
  const showManualFields = vehicleState.manualVehicleConfiguration || Boolean(vehicleState.modelId && selectedYear && !engineVariants.length)
  const mileageKm = parseMileageKm(mileage)

  const sellerVehicle = {
    makeId: selectedMake?.id,
    makeName: selectedMake?.name,
    modelId: selectedModel?.id,
    modelName: selectedModel?.name,
    vehicleYear: selectedYear,
    generationId: selectedGeneration?.id,
    generationName: selectedGeneration ? formatGenerationLabel(selectedGeneration) : undefined,
    engineVariantId: selectedEngineVariant?.id,
    engineLabel: selectedEngineVariant ? formatEngineVariant(selectedEngineVariant) : undefined,
    fuelType: selectedEngineVariant?.fuelType ?? (manualFuelType || undefined),
    engineCapacityCc: selectedEngineVariant?.displacementCc ?? (Number(manualEngineCapacityCc) || undefined),
    powerHp: selectedEngineVariant?.powerHp,
    drivetrain: selectedEngineVariant ? mapEngineDrivetrain(selectedEngineVariant.drivetrain) : manualDrivetrain || undefined,
    transmission: selectedEngineVariant?.transmission ?? (manualTransmission || undefined),
    manualVehicleConfiguration: showManualFields,
    mileageKm,
    comment: comment || undefined,
  }

  const sellerCondition = {
    mileageKm,
    mechanicalCondition: mechanicalCondition || undefined,
    bodyCondition: bodyCondition || undefined,
    seriousAccidentHistory: seriousAccidentHistory || undefined,
    documentsStatus: documentsStatus || undefined,
  }

  const sellerIntentInput = {
    type: sellerIntent,
    desiredVehicleText: sellerIntent === 'trade_in' ? desiredVehicleText || undefined : undefined,
  }

  const marketQuery = buildVehicleMarketQuery(sellerVehicle, sellerCondition)
  const marketRequestKey = canAttemptMarketRequest(marketQuery, mileageKm, valuationReadyFields(mechanicalCondition, bodyCondition))
    ? JSON.stringify(marketQuery)
    : ''
  const debouncedMarketRequestKey = useDebounce(marketRequestKey, 650)
  const valuation = {
    ...evaluateSellerValuationReadiness({
      vehicle: sellerVehicle,
      condition: sellerCondition,
      sellerIntent: sellerIntentInput,
    }),
    market: marketState.status === 'ready' ? marketState.valuation : marketQuery ? createNoProviderMarketValuation() : undefined,
    offerReadiness: evaluateOfferReadiness({
      vehicle: sellerVehicle,
      condition: sellerCondition,
      sellerIntent: sellerIntentInput,
      marketValuation: marketState.status === 'ready' ? marketState.valuation : marketQuery ? createNoProviderMarketValuation() : undefined,
    }),
  }

  const canSubmit = valuation.status === 'ready_for_review'

  useEffect(() => {
    if (!vehicleState.makeId) {
      return
    }

    let cancelled = false
    fetch(`/vehicle-taxonomy/${vehicleState.makeId}.json`)
      .then((response) => {
        if (!response.ok) throw new Error(`Vehicle taxonomy chunk ${vehicleState.makeId} failed: ${response.status}`)
        return response.json() as Promise<VehicleMakeDetail>
      })
      .then((detail) => {
        if (!cancelled) setMakeDetail(detail)
      })
      .catch((error) => {
        console.error(error)
        if (!cancelled) setMakeDetail(undefined)
      })

    return () => {
      cancelled = true
    }
  }, [vehicleState.makeId])

  useEffect(() => {
    const requestId = marketRequestRef.current + 1
    marketRequestRef.current = requestId
    if (!debouncedMarketRequestKey) {
      const timer = window.setTimeout(() => setMarketState({ status: 'idle' }), 0)
      return () => window.clearTimeout(timer)
    }

    const controller = new AbortController()
    const loadingTimer = window.setTimeout(() => {
      if (marketRequestRef.current === requestId) setMarketState({ status: 'loading' })
    }, 0)

    fetch('/api/market/valuation', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: debouncedMarketRequestKey,
      signal: controller.signal,
    })
      .then((response) => {
        if (!response.ok) throw new Error(`Market valuation request failed: ${response.status}`)
        return response.json()
      })
      .then((payload) => {
        if (controller.signal.aborted || marketRequestRef.current !== requestId) return
        const valuation = parseMarketApiValuation(payload)
        setMarketState(valuation ? { status: 'ready', valuation } : { status: 'idle' })
      })
      .catch(() => {
        if (!controller.signal.aborted && marketRequestRef.current === requestId) {
          setMarketState({ status: 'error' })
        }
      })

    return () => {
      window.clearTimeout(loadingTimer)
      controller.abort()
    }
  }, [debouncedMarketRequestKey])

  const openLeadModal = () => {
    if (!canSubmit) return
    setLeadSnapshot(createSellLeadSnapshot({
      vehicle: sellerVehicle,
      condition: sellerCondition,
      sellerIntent: sellerIntentInput,
      marketValuation: marketState.status === 'ready' ? marketState.valuation : undefined,
    }))
  }

  return (
    <>
      <main className="bg-sand pt-16">
        <section className="border-b border-slate bg-snow">
          <div className="mx-auto max-w-[1280px] px-5 py-12 md:px-8 md:py-16">
            <span className="mb-4 block text-[11px] font-semibold uppercase tracking-[0.18em] text-stone">
              Продажа автомобиля
            </span>
            <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_380px] lg:items-end">
              <div>
                <h1 className="max-w-3xl text-4xl font-extrabold leading-tight tracking-tight text-ink md:text-5xl">
                  Продать автомобиль
                </h1>
                <p className="mt-5 max-w-2xl text-base leading-relaxed text-stone">
                  Получите предварительную оценку и предложение AutoVed. Укажите автомобиль и его состояние — остальное проверим сами.
                </p>
              </div>
              <div className="border border-slate bg-sand p-5">
                <p className="text-sm leading-relaxed text-stone">
                  Точную стоимость определим после проверки автомобиля, комплектации, истории и текущего рынка. На этой странице мы не показываем выдуманную цену.
                </p>
              </div>
            </div>
          </div>
        </section>

        <section className="mx-auto grid max-w-[1280px] gap-8 px-5 py-10 md:px-8 lg:grid-cols-[minmax(0,1fr)_400px] lg:items-start">
          <div className="space-y-8">
            <FormSection eyebrow="Шаг 1" title="Автомобиль">
              <div className="grid gap-5 md:grid-cols-2">
                <SearchCombobox
                  label="Марка"
                  value={vehicleState.makeId}
                  inputValue={vehicleState.makeQuery}
                  options={makeOptions}
                  onInputChange={(value) => {
                    setVehicleState((state) => {
                      const currentMakeName = state.makeId ? getVehicleMake(state.makeId)?.name : undefined
                      if (state.makeId && currentMakeName !== value) {
                        setMakeDetail(undefined)
                        return resetSellerVehicleAfterMakeChange(state, { makeId: '', makeQuery: value })
                      }
                      return { ...state, makeQuery: value }
                    })
                  }}
                  onChange={(value) => {
                    const make = getVehicleMake(value)
                    setMakeDetail(undefined)
                    setVehicleState((state) => resetSellerVehicleAfterMakeChange(state, { makeId: value, makeQuery: make?.name ?? '' }))
                  }}
                  onClear={() => {
                    setMakeDetail(undefined)
                    setVehicleState((state) => resetSellerVehicleAfterMakeChange(state, { makeId: '', makeQuery: '' }))
                  }}
                  placeholder="Начните вводить марку"
                  emptyText="Марка не найдена"
                />
                <SearchCombobox
                  label="Модель"
                  value={vehicleState.modelId}
                  inputValue={vehicleState.modelQuery}
                  options={modelOptions}
                  disabled={!vehicleState.makeId || makeDetailLoading}
                  onInputChange={(value) => {
                    setVehicleState((state) => {
                      const currentModelName = state.modelId ? getVehicleModel(makeDetail, state.modelId)?.name : undefined
                      if (state.modelId && currentModelName !== value) {
                        return resetSellerVehicleAfterModelChange(state, { modelId: '', modelQuery: value })
                      }
                      return { ...state, modelQuery: value }
                    })
                  }}
                  onChange={(value) => {
                    const model = getVehicleModel(makeDetail, value)
                    const firstYear = getVehicleYears(makeDetail, value)[0]
                    setVehicleState((state) => resetSellerVehicleAfterModelChange(state, {
                      modelId: value,
                      modelQuery: model?.name ?? '',
                      year: firstYear ? String(firstYear) : '',
                    }))
                  }}
                  onClear={() => setVehicleState((state) => resetSellerVehicleAfterModelChange(state, { modelId: '', modelQuery: '' }))}
                  placeholder={makeDetailLoading ? 'Загружаем модели...' : vehicleState.makeId ? 'Начните вводить модель' : 'Сначала выберите марку'}
                  emptyText="Модель не найдена"
                />
                <CustomSelect
                  label="Год выпуска"
                  value={vehicleState.year}
                  onChange={(value) => setVehicleState((state) => resetSellerVehicleAfterYearChange(state, value))}
                  options={yearOptions.length ? yearOptions : [{ value: '', label: 'Сначала выберите модель' }]}
                />
                {showGenerationSelect && (
                  <CustomSelect
                    label="Поколение"
                    value={vehicleState.generationId}
                    onChange={(value) => setVehicleState((state) => resetSellerVehicleAfterGenerationChange(state, value))}
                    options={[{ value: '', label: 'Выберите поколение' }, ...generationOptions]}
                  />
                )}
                {engineVariants.length > 0 && !vehicleState.manualVehicleConfiguration && (
                  <div className="md:col-span-2">
                    <SearchCombobox
                      label="Двигатель"
                      value={vehicleState.engineVariantId}
                      inputValue={vehicleState.engineQuery}
                      options={engineOptions}
                      disabled={!vehicleState.modelId || !selectedYear || (showGenerationSelect && !vehicleState.generationId)}
                      onInputChange={(value) => {
                        setVehicleState((state) => {
                          const currentEngine = findVehicleEngineVariant(engineVariants, state.engineVariantId)
                          if (state.engineVariantId && currentEngine && formatEngineVariant(currentEngine) !== value) {
                            return { ...state, engineVariantId: '', engineQuery: value }
                          }
                          return { ...state, engineQuery: value }
                        })
                      }}
                      onChange={(value) => {
                        const engine = findVehicleEngineVariant(engineVariants, value)
                        setVehicleState((state) => ({ ...state, engineVariantId: value, engineQuery: engine ? formatEngineVariant(engine) : '' }))
                      }}
                      onClear={() => setVehicleState((state) => ({ ...state, engineVariantId: '', engineQuery: '' }))}
                      placeholder="Выберите версию двигателя"
                      emptyText="Двигатель не найден"
                    />
                    <button
                      type="button"
                      onClick={() => setVehicleState((state) => ({ ...state, engineVariantId: '', engineQuery: '', manualVehicleConfiguration: true }))}
                      className="mt-3 text-sm font-bold text-navy hover:underline focus:outline-none focus:ring-2 focus:ring-navy/25"
                    >
                      Не нашли свой двигатель? Указать параметры вручную
                    </button>
                  </div>
                )}
                {showManualFields && (
                  <div className="grid gap-5 md:col-span-2 md:grid-cols-2">
                    <div className="md:col-span-2">
                      <p className="text-sm leading-relaxed text-stone">Если точной версии нет в списке, параметры можно оставить частично пустыми — специалист уточнит их по документам.</p>
                    </div>
                    <CustomSelect label="Тип двигателя" value={manualFuelType} onChange={setManualFuelType} options={manualFuelOptions} />
                    <CustomSelect label="Объём двигателя" value={manualEngineCapacityCc} onChange={setManualEngineCapacityCc} options={manualVolumeOptions} />
                    <CustomSelect label="Привод" value={manualDrivetrain} onChange={setManualDrivetrain} options={drivetrainOptions} />
                    <CustomSelect label="Коробка передач" value={manualTransmission} onChange={setManualTransmission} options={transmissionOptions} />
                    {engineVariants.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setVehicleState((state) => ({ ...state, manualVehicleConfiguration: false }))}
                        className="text-left text-sm font-bold text-navy hover:underline focus:outline-none focus:ring-2 focus:ring-navy/25 md:col-span-2"
                      >
                        Вернуться к выбору двигателя из списка
                      </button>
                    )}
                  </div>
                )}
              </div>
            </FormSection>

            <FormSection eyebrow="Шаг 2" title="Пробег и состояние">
              <div className="grid gap-6">
                <div>
                  <label htmlFor="seller-mileage" className="mb-2 block text-xs font-semibold uppercase tracking-wide text-stone">Пробег, км</label>
                  <input
                    id="seller-mileage"
                    type="text"
                    inputMode="numeric"
                    value={mileage}
                    onChange={(event) => setMileage(event.target.value.replace(/\D/g, '').slice(0, 7))}
                    placeholder="128 000"
                    className="w-full border border-slate bg-snow px-4 py-3 text-sm font-semibold text-ink placeholder:text-stone/50 focus:border-navy focus:outline-none focus:ring-2 focus:ring-navy/10"
                  />
                  {mileageKm !== undefined && <p className="mt-2 text-xs text-stone">{formatMileageKm(mileageKm)}</p>}
                </div>
                <ChoiceGroup
                  label="Техническое состояние"
                  value={mechanicalCondition}
                  options={mechanicalConditionOptions}
                  onChange={(value) => setMechanicalCondition(value as SellerMechanicalCondition)}
                />
                <ChoiceGroup
                  label="Кузов"
                  value={bodyCondition}
                  options={bodyConditionOptions}
                  onChange={(value) => setBodyCondition(value as SellerBodyCondition)}
                />
                <Segmented
                  label="Были серьёзные ДТП?"
                  value={seriousAccidentHistory}
                  options={accidentHistoryOptions}
                  onChange={(value) => setSeriousAccidentHistory(value as SellerAccidentHistory)}
                />
                <Segmented
                  label="Документы"
                  value={documentsStatus}
                  options={documentsStatusOptions}
                  onChange={(value) => setDocumentsStatus(value as SellerDocumentsStatus)}
                />
              </div>
            </FormSection>

            <FormSection eyebrow="Шаг 3" title="Что хотите сделать">
              <ChoiceGroup
                label="Цель"
                value={sellerIntent}
                options={sellerIntentOptions}
                onChange={(value) => setSellerIntent(value as SellerIntentType)}
              />
              {sellerIntent === 'trade_in' && (
                <TextArea
                  label="Какой автомобиль рассматриваете?"
                  value={desiredVehicleText}
                  onChange={setDesiredVehicleText}
                  placeholder="Например: кроссовер до $30 000, 2021+, полный привод"
                />
              )}
              <TextArea
                label="Комментарий об автомобиле"
                value={comment}
                onChange={setComment}
                placeholder="Например: есть второй комплект колёс, недавно сделано ТО, есть царапина на двери"
              />
            </FormSection>
          </div>

          <SellResultCard
            vehicleTitle={[selectedMake?.name, selectedModel?.name, selectedYear].filter(Boolean).join(' · ')}
            engineLabel={selectedEngineVariant ? formatEngineVariant(selectedEngineVariant) : undefined}
            mileage={formatMileageKm(mileageKm)}
            mechanicalCondition={formatMechanicalCondition(mechanicalCondition)}
            bodyCondition={formatBodyCondition(bodyCondition)}
            accidentHistory={formatAccidentHistory(seriousAccidentHistory)}
            documentsStatus={formatDocumentsStatus(documentsStatus)}
            sellerIntent={formatSellerIntent(sellerIntent)}
            desiredVehicleText={sellerIntent === 'trade_in' ? desiredVehicleText : ''}
            valuation={valuation}
            marketLoading={marketState.status === 'loading'}
            marketError={marketState.status === 'error'}
            ctaLabel={sellerIntent === 'trade_in' ? 'Получить предложение по обмену' : 'Получить предложение AutoVed'}
            canSubmit={canSubmit}
            onSubmit={openLeadModal}
            leadButtonRef={leadButtonRef}
          />
        </section>
      </main>
      <LeadModal
        key={leadSnapshot?.capturedAt ?? 'closed'}
        open={Boolean(leadSnapshot)}
        snapshot={leadSnapshot}
        initialComment={comment}
        heading={sellerIntent === 'trade_in' ? 'Ваш запрос на обмен' : 'Ваш запрос на продажу'}
        supportingCopy="Передадим специалисту данные автомобиля и свяжемся с вами по этому запросу."
        onClose={() => {
          setLeadSnapshot(undefined)
          leadButtonRef.current?.focus()
        }}
      />
    </>
  )
}

function FormSection({ eyebrow, title, children }: { eyebrow: string; title: string; children: ReactNode }) {
  return (
    <section className="border border-slate bg-snow p-5 md:p-7">
      <span className="mb-3 block text-[11px] font-semibold uppercase tracking-[0.18em] text-stone">{eyebrow}</span>
      <h2 className="mb-6 text-2xl font-extrabold tracking-tight text-ink md:text-3xl">{title}</h2>
      {children}
    </section>
  )
}

function ChoiceGroup({
  label,
  value,
  options,
  onChange,
}: {
  label: string
  value: string
  options: Array<{ value: string; label: string; description?: string }>
  onChange: (value: string) => void
}) {
  return (
    <fieldset>
      <legend className="mb-3 text-xs font-semibold uppercase tracking-wide text-stone">{label}</legend>
      <div className="grid gap-2 sm:grid-cols-2">
        {options.map((option) => (
          <button
            key={option.value}
            type="button"
            onClick={() => onChange(option.value)}
            className={`min-h-[68px] border px-4 py-3 text-left transition-colors focus:outline-none focus:ring-2 focus:ring-navy/25 ${
              value === option.value ? 'border-navy bg-navy text-sand' : 'border-slate bg-snow text-ink hover:border-ink'
            }`}
          >
            <span className="block text-sm font-bold">{option.label}</span>
            {option.description && <span className={`mt-1 block text-xs leading-relaxed ${value === option.value ? 'text-sand/70' : 'text-stone'}`}>{option.description}</span>}
          </button>
        ))}
      </div>
    </fieldset>
  )
}

function Segmented({
  label,
  value,
  options,
  onChange,
}: {
  label: string
  value: string
  options: Array<{ value: string; label: string }>
  onChange: (value: string) => void
}) {
  return (
    <fieldset>
      <legend className="mb-3 text-xs font-semibold uppercase tracking-wide text-stone">{label}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map((option) => (
          <button
            key={option.value}
            type="button"
            onClick={() => onChange(option.value)}
            className={`min-h-11 border px-4 py-2.5 text-sm font-bold transition-colors focus:outline-none focus:ring-2 focus:ring-navy/25 ${
              value === option.value ? 'border-navy bg-navy text-sand' : 'border-slate bg-snow text-ink hover:border-ink'
            }`}
          >
            {option.label}
          </button>
        ))}
      </div>
    </fieldset>
  )
}

function TextArea({
  label,
  value,
  onChange,
  placeholder,
}: {
  label: string
  value: string
  onChange: (value: string) => void
  placeholder: string
}) {
  return (
    <div className="mt-6">
      <label className="mb-2 block text-xs font-semibold uppercase tracking-wide text-stone">{label}</label>
      <textarea
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        rows={4}
        className="w-full resize-none border border-slate bg-snow px-4 py-3 text-sm font-medium text-ink placeholder:text-stone/50 focus:border-navy focus:outline-none focus:ring-2 focus:ring-navy/10"
      />
    </div>
  )
}

function SellResultCard({
  vehicleTitle,
  engineLabel,
  mileage,
  mechanicalCondition,
  bodyCondition,
  accidentHistory,
  documentsStatus,
  sellerIntent,
  desiredVehicleText,
  valuation,
  marketLoading,
  marketError,
  ctaLabel,
  canSubmit,
  onSubmit,
  leadButtonRef,
}: {
  vehicleTitle: string
  engineLabel?: string
  mileage?: string
  mechanicalCondition?: string
  bodyCondition?: string
  accidentHistory?: string
  documentsStatus?: string
  sellerIntent?: string
  desiredVehicleText?: string
  valuation: ReturnType<typeof evaluateSellerValuationReadiness> & { market?: LeadMarketValuation; offerReadiness?: OfferReadinessResult }
  marketLoading: boolean
  marketError: boolean
  ctaLabel: string
  canSubmit: boolean
  onSubmit: () => void
  leadButtonRef: RefObject<HTMLButtonElement | null>
}) {
  const rows = [
    { label: 'Автомобиль', value: vehicleTitle },
    { label: 'Двигатель', value: engineLabel },
    { label: 'Пробег', value: mileage },
    { label: 'Технически', value: mechanicalCondition },
    { label: 'Кузов', value: bodyCondition },
    { label: 'Серьёзные ДТП', value: accidentHistory },
    { label: 'Документы', value: documentsStatus },
    { label: 'Цель', value: sellerIntent },
    { label: 'Рассматривает', value: desiredVehicleText },
  ].filter((row) => row.value)

  return (
    <aside className="border border-slate bg-snow p-5 md:p-6 lg:sticky lg:top-24">
      <p className="mb-4 text-xs font-semibold uppercase tracking-[0.15em] text-stone">Предварительная оценка</p>
      <div className="border-b border-slate pb-5">
        <h2 className="text-2xl font-extrabold tracking-tight text-ink">
          {vehicleTitle || 'Укажите автомобиль'}
        </h2>
        {engineLabel && <p className="mt-2 text-sm font-bold text-navy">{engineLabel}</p>}
        <p className="mt-4 text-sm leading-relaxed text-stone">{valuation.explanation}</p>
      </div>

      {marketLoading && (
        <div className="border-b border-slate py-5">
          <p className="text-sm font-semibold text-ink">Сравниваем с рынком...</p>
          <p className="mt-2 text-xs leading-relaxed text-stone">Проверяем сохранённые рыночные наблюдения по сопоставимым автомобилям.</p>
        </div>
      )}

      {marketError && (
        <div role="status" className="border-b border-slate py-5">
          <p className="text-sm font-semibold text-ink">Рыночный ориентир временно не загрузился</p>
          <p className="mt-2 text-xs leading-relaxed text-stone">Заявку можно отправить без него. Специалист проверит рынок вручную перед предложением.</p>
        </div>
      )}

      {valuation.market?.status === 'available' && (
        <div className="border-b border-slate py-5">
          <p className="mb-2 text-xs font-bold uppercase tracking-wide text-stone">
            {valuation.market.querySpecificity === 'broad' ? 'Ориентир по рынку модели' : 'Ориентир рынка'}
          </p>
          <p className="text-3xl font-extrabold text-navy">
            ${valuation.market.range.low.toLocaleString('ru-RU')}–${valuation.market.range.high.toLocaleString('ru-RU')}
          </p>
          <p className="mt-2 text-sm text-stone">
            {valuation.market.querySpecificity === 'broad'
              ? `По ${valuation.market.comparableCount} автомобилям этой модели и близких лет`
              : `По ${valuation.market.comparableCount} сопоставимым автомобилям`}
          </p>
          <div className="mt-4 space-y-2 text-sm">
            <div className="flex justify-between gap-4">
              <span className="text-stone">Медианная цена</span>
              <span className="font-semibold text-ink">~${valuation.market.median.toLocaleString('ru-RU')}</span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-stone">Актуальность</span>
              <span className="font-semibold text-ink">{formatFreshnessForCustomer(valuation.market.freshness)}</span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-stone">Основание</span>
              <span className="font-semibold text-ink">{formatConfidenceForCustomer(valuation.market.confidence)}</span>
            </div>
          </div>
          <p className="mt-4 text-xs leading-relaxed text-stone">
            Диапазон рассчитан по ценам объявлений сопоставимых автомобилей. Фактическая цена сделки может отличаться.
          </p>
        </div>
      )}

      <div className="border-b border-slate py-5">
        <p className="mb-2 text-xs font-bold uppercase tracking-wide text-stone">Предложение AutoVed</p>
        <p className="text-sm leading-relaxed text-stone">
          Рыночный ориентир помогает понять цены объявлений. Индивидуальное предложение подготовим после проверки состояния, комплектации и документов.
        </p>
        {valuation.offerReadiness?.customerRequirements.length ? (
          <p className="mt-3 text-xs leading-relaxed text-stone">{valuation.offerReadiness.customerNextStep}</p>
        ) : null}
      </div>

      {rows.length > 0 && (
        <div className="space-y-3 border-b border-slate py-5">
          {rows.map((row) => (
            <div key={row.label} className="grid grid-cols-[120px_minmax(0,1fr)] gap-4 text-sm">
              <span className="font-semibold text-stone">{row.label}</span>
              <span className="font-semibold text-ink">{row.value}</span>
            </div>
          ))}
        </div>
      )}

      {valuation.missingFactors.length > 0 && (
        <div className="border-b border-slate py-5">
          <p className="mb-3 text-xs font-bold uppercase tracking-wide text-stone">Нужно уточнить</p>
          <div className="flex flex-wrap gap-2">
            {valuation.missingFactors.map((factor) => (
              <span key={factor} className="border border-slate px-2.5 py-1 text-xs font-semibold text-stone">{factor}</span>
            ))}
          </div>
        </div>
      )}

      <div className="border-b border-slate py-5">
        <p className="mb-3 text-xs font-bold uppercase tracking-wide text-stone">Что будет дальше</p>
        <ol className="space-y-2 text-sm leading-relaxed text-stone">
          <li>1. Проверим комплектацию и рынок</li>
          <li>2. Уточним состояние автомобиля</li>
          <li>3. Предложим вариант выкупа или trade-in</li>
        </ol>
      </div>

      <button
        ref={leadButtonRef}
        type="button"
        disabled={!canSubmit}
        onClick={onSubmit}
        className={`mt-5 w-full px-5 py-3.5 text-sm font-bold transition-colors focus:outline-none focus:ring-2 focus:ring-navy/25 ${
          canSubmit ? 'bg-navy text-sand hover:bg-navy-dark' : 'cursor-not-allowed bg-mist text-stone'
        }`}
      >
        {ctaLabel}
      </button>
      <p className="mt-3 text-xs leading-relaxed text-stone">
        Контакты укажете в следующем окне. На этом этапе мы не просим паспортные данные или VIN.
      </p>
    </aside>
  )
}

function canAttemptMarketRequest(
  query: ReturnType<typeof buildVehicleMarketQuery>,
  mileageKm: number | undefined,
  conditionReady: boolean
) {
  return Boolean(query?.make && query.model && query.year && mileageKm !== undefined && conditionReady)
}

function valuationReadyFields(mechanicalCondition: string, bodyCondition: string) {
  return Boolean(mechanicalCondition && bodyCondition)
}

function parseMarketApiValuation(payload: unknown): LeadMarketValuation | undefined {
  if (!isRecord(payload) || payload.ok !== true || !isRecord(payload.valuation)) return undefined
  const valuation = payload.valuation
  if (valuation.status === 'available' && isRecord(valuation.range)) {
    const low = numberValue(valuation.range.low)
    const high = numberValue(valuation.range.high)
    const median = numberValue(valuation.median)
    const comparableCount = numberValue(valuation.comparableCount)
    const confidence = typeof valuation.confidence === 'string' ? valuation.confidence : undefined
    const freshness = typeof valuation.freshness === 'string' ? valuation.freshness : undefined
    const querySpecificity = typeof valuation.querySpecificity === 'string' ? valuation.querySpecificity : undefined
    const evaluatedAt = typeof valuation.evaluatedAt === 'string' ? valuation.evaluatedAt : new Date().toISOString()
    if (low === undefined || high === undefined || median === undefined || comparableCount === undefined) return undefined
    if (confidence !== 'high' && confidence !== 'medium' && confidence !== 'low') return undefined
    if (freshness !== 'fresh' && freshness !== 'aging' && freshness !== 'stale') return undefined
    return {
      status: 'available',
      range: { low, high, currency: 'USD' },
      median,
      comparableCount,
      confidence,
      querySpecificity: querySpecificity === 'broad' || querySpecificity === 'partially_configured' || querySpecificity === 'configured' || querySpecificity === 'highly_configured'
        ? querySpecificity
        : undefined,
      freshness,
      evaluatedAt,
    }
  }
  if (valuation.status === 'insufficient_data') {
    return {
      status: 'insufficient_data',
      reason: 'Недостаточно рыночных наблюдений',
      evaluatedAt: typeof valuation.evaluatedAt === 'string' ? valuation.evaluatedAt : new Date().toISOString(),
    }
  }
  return undefined
}

function formatConfidenceForCustomer(value: 'high' | 'medium' | 'low') {
  if (value === 'high') return 'Много близких предложений'
  if (value === 'medium') return 'Есть сопоставимые предложения'
  return 'Мало близких предложений'
}

function formatFreshnessForCustomer(value: 'fresh' | 'aging' | 'stale') {
  if (value === 'fresh') return 'Сегодня'
  if (value === 'aging') return 'Последние дни'
  return 'Устаревшие данные'
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function numberValue(value: unknown) {
  const number = Number(value)
  return Number.isFinite(number) ? number : undefined
}
