"use client";

import Image from 'next/image'
import MarketReference from '@/components/vehicles/MarketReference'
import {importMarketQuery} from '@/lib/domain/market/api'
import {useImportOperations} from '@/components/SiteSettingsProvider'
import Link from 'next/link'
import { useEffect, useId, useMemo, useRef, useState, type RefObject } from 'react'
import CustomSelect from '@/components/CustomSelect'
import LeadModal from '@/components/leads/LeadModal'
import SearchCombobox from '@/components/ui/SearchCombobox'
import { useDebounce } from '@/hooks/useDebounce'
import { createImportLeadSnapshot, type ImportLeadSnapshot } from '@/lib/domain/calculators/import-lead'
import {
  calculateConsumerImportPlan,
  buildImportCalculationTrace,
  formatImportMoney,
  type ConsumerEngineType,
  type ImportConsumerIntent,
  type ImportCalculationMode,
  type ImportSourceMarket,
} from '@/lib/domain/calculators/import'
import { assertActiveScenarioInvariants, deriveActiveImportScenario, type DrivetrainPreference } from '@/lib/domain/calculators/import-scenario'
import {
  findVehicleEngineVariant,
  formatEngineVariant,
  formatGenerationLabel,
  generateVehicleYears,
  getVehicleEngineVariants,
  getVehicleGenerations,
  getVehicleMake,
  getVehicleModel,
  getVehicleYears,
  mapEngineDrivetrain,
  mapEngineFuelToConsumerType,
  parseLegacyMakeModel,
  resolveVehicleGeneration,
  searchVehicleEngineVariants,
  searchVehicleMakes,
  searchVehicleModels,
} from '@/lib/domain/vehicles/taxonomy/repository'
import type { VehicleMakeDetail } from '@/lib/domain/vehicles/taxonomy/types'
import type { DrivetrainType } from '@/lib/domain/vehicles/types'

type UserIntent = 'knownModel' | 'helpChoose'
const sourceOptions = [
  { value: 'any', label: 'Неважно' },
  { value: 'europe', label: 'Европа' },
  { value: 'russia', label: 'Россия' },
]

const vehicleYears = generateVehicleYears()
const TAXONOMY_SEARCH_LIMIT = 5000
const yearOptions = vehicleYears.map((year) => ({ value: String(year), label: `${year}+` }))
const concreteYearOptions = vehicleYears.map((year) => ({ value: String(year), label: String(year) }))
const engineTypeOptions = [
  { value: 'any', label: 'Неважно' },
  { value: 'gasoline', label: 'Бензин' },
  { value: 'diesel', label: 'Дизель' },
  { value: 'hybrid', label: 'Гибрид' },
  { value: 'electric', label: 'Электро' },
]
const engineVolumeOptions = [
  { value: '', label: 'Неважно' },
  { value: '1', label: '1.0 л' },
  { value: '1.5', label: '1.5 л' },
  { value: '1.6', label: '1.6 л' },
  { value: '2', label: '2.0 л' },
  { value: '2.5', label: '2.5 л' },
  { value: '3', label: '3.0 л' },
]
const drivetrainOptions = [
  { value: 'all', label: 'Полный' },
  { value: 'front', label: 'Передний' },
  { value: 'rear', label: 'Задний' },
]
const bodyTypeOptions = [
  { value: 'crossover', label: 'Кроссовер' },
  { value: 'sedan', label: 'Седан' },
  { value: 'wagon', label: 'Универсал' },
  { value: 'hatchback', label: 'Хэтчбек' },
]

const processSteps = [
  { n: '01', t: 'Фиксируем бюджет и требования', d: 'Понимаем лимит под ключ, желаемую модель или сценарий использования.' },
  { n: '02', t: 'Ищем варианты', d: 'Смотрим Европу и Россию, если рынок заранее не ограничен.' },
  { n: '03', t: 'Проверяем автомобиль', d: 'VIN, историю, документы, комплектацию и доступные сведения о состоянии.' },
  { n: '04', t: 'Согласовываем расчёт', d: 'Показываем автомобиль, структуру расходов и условия сделки до покупки.' },
  { n: '05', t: 'Покупаем после approval', d: 'Переходим к покупке только после вашего подтверждения.' },
  { n: '06', t: 'Доставляем и оформляем', d: 'Организуем логистику и документы. Обычно ориентируемся на срок до месяца.' },
]

export default function ImportPage() {
  const operations=useImportOperations()
  const initialQuery = getInitialQuery()
  const legacyVehicle = parseLegacyMakeModel(initialQuery.model ?? '')
  const initialModelQuery = initialQuery.model ?? legacyVehicle.modelQuery ?? ''
  const initialMakeId = initialQuery.make ? searchVehicleMakes(initialQuery.make, { limit: 1 })[0]?.id ?? '' : legacyVehicle.make?.id ?? ''
  const initialModelId = initialQuery.modelId ?? ''
  const [mode, setMode] = useState<ImportCalculationMode>(initialQuery.vehiclePrice ? 'vehiclePrice' : 'totalBudget')
  const [intent, setIntent] = useState<UserIntent>(initialQuery.model ? 'knownModel' : 'helpChoose')
  const [sourceMarket, setSourceMarket] = useState<ImportSourceMarket>((initialQuery.source as ImportSourceMarket) || 'any')
  const [budget, setBudget] = useState(Number(initialQuery.budget) || 30000)
  const [vehiclePrice, setVehiclePrice] = useState(Number(initialQuery.vehiclePrice) || 22000)
  const [makeId, setMakeId] = useState(initialMakeId)
  const [modelId, setModelId] = useState(initialModelId)
  const [makeQuery, setMakeQuery] = useState(getVehicleMake(initialMakeId)?.name ?? initialQuery.make ?? legacyVehicle.make?.name ?? '')
  const [modelQuery, setModelQuery] = useState(initialModelQuery)
  const [makeDetail, setMakeDetail] = useState<VehicleMakeDetail | undefined>()
  const [generationId, setGenerationId] = useState('')
  const [engineVariantId, setEngineVariantId] = useState('')
  const [engineQuery, setEngineQuery] = useState('')
  const [manualVehicleConfiguration, setManualVehicleConfiguration] = useState(false)
  const [bodyType, setBodyType] = useState(initialQuery.body ?? '')
  const [knownVehicleYear, setKnownVehicleYear] = useState(initialQuery.yearFrom ?? '2021')
  const [discoveryYearFrom, setDiscoveryYearFrom] = useState(initialQuery.yearFrom ?? '2021')
  const [knownManualEngineType, setKnownManualEngineType] = useState<ConsumerEngineType>((initialQuery.engine as ConsumerEngineType) || (initialQuery.fuel as ConsumerEngineType) || 'any')
  const [discoveryEngineType, setDiscoveryEngineType] = useState<ConsumerEngineType>((initialQuery.engine as ConsumerEngineType) || (initialQuery.fuel as ConsumerEngineType) || 'any')
  const [knownManualDrivetrain, setKnownManualDrivetrain] = useState(initialQuery.drivetrain ?? '')
  const [discoveryDrivetrain, setDiscoveryDrivetrain] = useState(initialQuery.drivetrain ?? '')
  const [knownManualEngineVolume, setKnownManualEngineVolume] = useState(initialQuery.engineVolume ?? '')
  const [discoveryEngineVolume, setDiscoveryEngineVolume] = useState(initialQuery.engineVolume ?? '')
  const [comment, setComment] = useState('')
  const [leadSnapshot, setLeadSnapshot] = useState<ImportLeadSnapshot | undefined>()
  const leadCtaRef = useRef<HTMLButtonElement>(null)
  const selectedMake = getVehicleMake(makeId)
  const selectedModel = getVehicleModel(makeDetail, modelId)
  const makeDetailLoading = Boolean(makeId && !makeDetail)
  const selectedYear = Number(knownVehicleYear) || undefined
  const debouncedMakeQuery = useDebounce(makeQuery, 250)
  const debouncedModelQuery = useDebounce(modelQuery, 250)
  const debouncedEngineQuery = useDebounce(engineQuery, 250)
  const makeOptions = searchVehicleMakes(debouncedMakeQuery, { limit: TAXONOMY_SEARCH_LIMIT }).map((make) => ({ value: make.id, label: make.name }))
  const modelOptions = makeDetail
    ? searchVehicleModels(makeDetail, debouncedModelQuery, { limit: TAXONOMY_SEARCH_LIMIT }).map((model) => ({ value: model.id, label: model.name }))
    : []
  const knownVehicleYears = getVehicleYears(makeDetail, modelId)
  const knownVehicleYearOptions = knownVehicleYears.map((year) => ({ value: String(year), label: String(year) }))
  const matchingGenerations = getVehicleGenerations(makeDetail, modelId, selectedYear)
  const selectedGeneration = generationId
    ? matchingGenerations.find((generation) => generation.id === generationId)
    : resolveVehicleGeneration(makeDetail, modelId, selectedYear)
  const generationOptions = matchingGenerations.map((generation) => ({ value: generation.id, label: formatGenerationLabel(generation) }))
  const engineVariants = getVehicleEngineVariants(makeDetail, modelId, selectedYear, selectedGeneration?.id)
  const selectedEngineVariant = findVehicleEngineVariant(engineVariants, engineVariantId)
  const engineOptions = searchVehicleEngineVariants(engineVariants, debouncedEngineQuery, { limit: TAXONOMY_SEARCH_LIMIT }).map((engine) => ({ value: engine.id, label: formatEngineVariant(engine) }))
  const showGenerationSelect = Boolean(modelId && selectedYear && matchingGenerations.length > 1)
  const showManualKnownFields = intent === 'knownModel' && (manualVehicleConfiguration || !engineVariants.length)
  const selectedEngineCapacityCc = selectedEngineVariant?.displacementCc
  const selectedEngineType = selectedEngineVariant ? mapEngineFuelToConsumerType(selectedEngineVariant.fuelType) : knownManualEngineType
  const selectedDrivetrain = selectedEngineVariant ? mapEngineDrivetrain(selectedEngineVariant.drivetrain) : knownManualDrivetrain

  useEffect(() => {
    if (!makeId) {
      return
    }

    let cancelled = false
    fetch(`/vehicle-taxonomy/${makeId}.json`)
      .then((response) => {
        if (!response.ok) throw new Error(`Vehicle taxonomy chunk ${makeId} failed: ${response.status}`)
        return response.json() as Promise<VehicleMakeDetail>
      })
      .then((detail) => {
        if (cancelled) return
        setMakeDetail(detail)
        const queryModel = initialModelId ? undefined : initialModelQuery
        if (!modelId && queryModel) {
          const model = searchVehicleModels(detail, queryModel, { limit: 1 })[0]
          if (model) {
            setModelId(model.id)
            setModelQuery(model.name)
          }
        }
      })
      .catch((error) => {
        console.error(error)
        if (!cancelled) setMakeDetail(undefined)
      })

    return () => {
      cancelled = true
    }
  }, [makeId, initialModelId, initialModelQuery, modelId])

  const activeScenario = useMemo(() => deriveActiveImportScenario({
    mode,
    totalBudgetDraft: budget,
    knownPriceDraft: vehiclePrice,
    vehicleIntent: intent,
    sourceMarket,
    knownVehicleDraft: {
      makeId: selectedMake?.id,
      makeName: selectedMake?.name,
      modelId: selectedModel?.id,
      modelName: selectedModel?.name,
      vehicleYear: selectedYear,
      generationId: selectedGeneration?.id,
      generationName: selectedGeneration?.name,
      engineVariantId: selectedEngineVariant?.id,
      engineLabel: selectedEngineVariant ? formatEngineVariant(selectedEngineVariant) : undefined,
      fuelType: selectedEngineVariant?.fuelType,
      engineType: selectedEngineType,
      engineCapacityCc: selectedEngineCapacityCc,
      engineVolumeLiters: selectedEngineCapacityCc ? undefined : Number(knownManualEngineVolume) || undefined,
      powerHp: selectedEngineVariant?.powerHp,
      transmission: selectedEngineVariant?.transmission,
      manualVehicleConfiguration: showManualKnownFields,
      drivetrain: selectedEngineVariant ? selectedDrivetrain as DrivetrainType : knownManualDrivetrain as DrivetrainPreference | '',
      comment: comment || undefined,
    },
    discoveryDraft: {
      bodyType,
      yearFrom: Number(discoveryYearFrom) || undefined,
      engineType: discoveryEngineType,
      engineVolumeLiters: Number(discoveryEngineVolume) || undefined,
      drivetrain: discoveryDrivetrain as DrivetrainPreference | '',
      comment: comment || undefined,
    },
  }), [mode, budget, vehiclePrice, intent, sourceMarket, selectedMake, selectedModel, selectedYear, selectedGeneration, selectedEngineVariant, selectedEngineType, selectedEngineCapacityCc, knownManualEngineVolume, showManualKnownFields, selectedDrivetrain, knownManualDrivetrain, comment, bodyType, discoveryYearFrom, discoveryEngineType, discoveryEngineVolume, discoveryDrivetrain])
  if (process.env.NODE_ENV !== 'production') assertActiveScenarioInvariants(activeScenario)
  const consumerInput = useMemo(()=>({...activeScenario.input,operations}),[activeScenario.input,operations])
  const consumerIntent = activeScenario.intent
  const result = useMemo(() => calculateConsumerImportPlan(consumerInput), [consumerInput])
  const calculationTrace = useMemo(() => buildImportCalculationTrace(consumerIntent, consumerInput, result), [consumerIntent, consumerInput, result])
  const showKnownManualEngineVolume = knownManualEngineType !== 'electric'
  const showDiscoveryEngineVolume = discoveryEngineType !== 'electric'

  const handleKnownVehicleYearChange = (value: string) => {
    setKnownVehicleYear(value)
    setGenerationId('')
    setEngineVariantId('')
    setEngineQuery('')
  }

  const handleDiscoveryYearChange = (value: string) => {
    setDiscoveryYearFrom(value)
  }

  const openLeadModal = () => {
    setLeadSnapshot(createImportLeadSnapshot(activeScenario, result))
  }

  const closeLeadModal = () => {
    setLeadSnapshot(undefined)
    leadCtaRef.current?.focus()
  }

  return (
    <main className="bg-sand pt-16">
      <section className="relative overflow-hidden bg-pitch">
        <div className="mx-auto grid min-h-[620px] max-w-[1320px] gap-10 px-5 py-16 md:px-8 lg:grid-cols-[minmax(0,1fr)_520px] lg:items-center lg:py-0">
          <div className="relative z-10 lg:py-24">
            <span className="mb-5 block text-[11px] font-semibold uppercase tracking-[0.18em] text-sand/45">
              Пригон под заказ
            </span>
            <h1 className="mb-6 text-4xl font-extrabold leading-[1.05] tracking-tight text-sand md:text-6xl">
              Найдём автомобиль, который помещается в ваш бюджет под ключ.
            </h1>
            <p className="mb-8 max-w-2xl text-base leading-relaxed text-sand/65">
              AutoVed ищет варианты в Европе и России, проверяет автомобиль и согласует расчёт до покупки. Обычно ориентируемся на срок до месяца, но не обещаем фиксированную дату без конкретного автомобиля.
            </p>
            <div className="flex flex-wrap gap-3">
              <a href="#planner" className="bg-navy px-6 py-3.5 text-sm font-bold text-sand hover:bg-navy-light">Рассчитать ориентир</a>
              <Link href={buildSelectHref(budget, bodyType, discoveryDrivetrain)} className="border border-sand/25 px-6 py-3.5 text-sm font-bold text-sand hover:border-sand/60">
                Подобрать автомобиль
              </Link>
            </div>
          </div>
          <div className="relative hidden h-full min-h-[620px] lg:block">
            <Image
              src="https://images.unsplash.com/photo-1485291571150-772bcfc10da5?w=1000&h=900&fit=crop&auto=format"
              alt="Автомобиль на транспортировке"
              fill
              sizes="520px"
              className="object-cover opacity-55"
              loading="eager"
              fetchPriority="high"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-pitch via-pitch/25 to-transparent" />
          </div>
        </div>
      </section>

      <section id="planner" className="py-14 md:py-20">
        <div className="mx-auto max-w-[1280px] px-5 md:px-8">
          <div className="mb-8 max-w-3xl">
            <span className="mb-3 block text-[11px] font-semibold uppercase tracking-[0.18em] text-stone">Планировщик бюджета</span>
            <h2 className="text-3xl font-extrabold text-ink md:text-4xl">Сначала считаем бюджет под ключ, а не только цену автомобиля.</h2>
          </div>

          <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_440px]">
            <div className="border border-slate bg-snow p-5 md:p-7">
              <Segmented
                label="Режим"
                value={mode}
                options={[
                  ['totalBudget', 'Есть общий бюджет'],
                  ['vehiclePrice', 'Знаю цену авто'],
                ]}
                onChange={(value) => setMode(value as ImportCalculationMode)}
              />

              <div className="mt-7 grid gap-5 md:grid-cols-2">
                <NumberField
                  label={mode === 'totalBudget' ? 'Ваш бюджет под ключ, $' : 'Стоимость автомобиля, $'}
                  value={mode === 'totalBudget' ? budget : vehiclePrice}
                  min={8000}
                  max={90000}
                  step={500}
                  onChange={mode === 'totalBudget' ? setBudget : setVehiclePrice}
                />
                <CustomSelect label="Рынок поиска" value={sourceMarket} onChange={(value) => setSourceMarket(value as ImportSourceMarket)} options={sourceOptions} />
                {consumerIntent === 'known_price_specific_vehicle' && sourceMarket === 'any' && (
                  <p className="text-xs leading-relaxed text-stone md:col-span-2">
                    Выберите, где найден автомобиль: Европа или Россия. Для конкретной цены рынок влияет на обязательные платежи.
                  </p>
                )}
              </div>

              <div className="mt-8">
                <Segmented
                  label="Что ищете?"
                  value={intent}
                  options={[
                    ['knownModel', 'Знаю модель'],
                    ['helpChoose', 'Помогите выбрать'],
                  ]}
                  onChange={(value) => setIntent(value as UserIntent)}
                />
              </div>

              {intent === 'knownModel' ? (
                <div className="mt-7 grid gap-5 md:grid-cols-2">
                  <SearchCombobox
                    label="Марка"
                    value={makeId}
                    inputValue={makeQuery}
                    options={makeOptions}
                    onInputChange={(value) => {
                      setMakeQuery(value)
                      if (makeId && getVehicleMake(makeId)?.name !== value) {
                        setMakeId('')
                        setMakeDetail(undefined)
                        setModelId('')
                        setModelQuery('')
                        setGenerationId('')
                        setEngineVariantId('')
                        setEngineQuery('')
                      }
                    }}
                    onChange={(value) => {
                      const make = getVehicleMake(value)
                      setMakeId(value)
                      setMakeQuery(make?.name ?? '')
                      setMakeDetail(undefined)
                      setModelId('')
                      setModelQuery('')
                      setGenerationId('')
                      setEngineVariantId('')
                      setEngineQuery('')
                      setManualVehicleConfiguration(false)
                    }}
                    onClear={() => {
                      setMakeId('')
                      setMakeQuery('')
                      setMakeDetail(undefined)
                      setModelId('')
                      setModelQuery('')
                      setGenerationId('')
                      setEngineVariantId('')
                      setEngineQuery('')
                      setManualVehicleConfiguration(false)
                    }}
                    placeholder="Начните вводить марку"
                    emptyText="Марка не найдена. Можно указать в комментарии."
                  />
                  <SearchCombobox
                    label="Модель"
                    value={modelId}
                    inputValue={modelQuery}
                    options={modelOptions}
                    disabled={!makeId || makeDetailLoading}
                    onInputChange={(value) => {
                      setModelQuery(value)
                      if (modelId && getVehicleModel(makeDetail, modelId)?.name !== value) {
                        setModelId('')
                        setGenerationId('')
                        setEngineVariantId('')
                        setEngineQuery('')
                      }
                    }}
                    onChange={(value) => {
                      const model = getVehicleModel(makeDetail, value)
                      setModelId(value)
                      setModelQuery(model?.name ?? '')
                      setKnownVehicleYear(String(getVehicleYears(makeDetail, value)[0] ?? 2021))
                      setGenerationId('')
                      setEngineVariantId('')
                      setEngineQuery('')
                      setManualVehicleConfiguration(false)
                    }}
                    onClear={() => {
                      setModelId('')
                      setModelQuery('')
                      setGenerationId('')
                      setEngineVariantId('')
                      setEngineQuery('')
                      setManualVehicleConfiguration(false)
                    }}
                    placeholder={makeDetailLoading ? 'Загружаем модели…' : makeId ? 'Начните вводить модель' : 'Сначала выберите марку'}
                    emptyText="Модель не найдена. Можно указать в комментарии."
                  />
                  <CustomSelect
                    label="Год выпуска"
                    value={knownVehicleYear}
                    onChange={handleKnownVehicleYearChange}
                    options={knownVehicleYearOptions.length ? knownVehicleYearOptions : concreteYearOptions}
                  />
                  {showGenerationSelect && (
                    <CustomSelect
                      label="Поколение"
                      value={generationId}
                      onChange={(value) => {
                        setGenerationId(value)
                        setEngineVariantId('')
                        setEngineQuery('')
                      }}
                      options={generationOptions}
                    />
                  )}
                  {engineVariants.length > 0 && !manualVehicleConfiguration && (
                    <div className="md:col-span-2">
                      <SearchCombobox
                        label="Двигатель"
                        value={engineVariantId}
                        inputValue={engineQuery}
                        options={engineOptions}
                        disabled={!modelId || !selectedYear || (showGenerationSelect && !generationId)}
                        onInputChange={(value) => {
                          setEngineQuery(value)
                          if (engineVariantId && selectedEngineVariant && formatEngineVariant(selectedEngineVariant) !== value) {
                            setEngineVariantId('')
                          }
                        }}
                        onChange={(value) => {
                          const engine = findVehicleEngineVariant(engineVariants, value)
                          setEngineVariantId(value)
                          setEngineQuery(engine ? formatEngineVariant(engine) : '')
                        }}
                        onClear={() => {
                          setEngineVariantId('')
                          setEngineQuery('')
                        }}
                        placeholder="Выберите версию двигателя"
                        emptyText="Двигатель не найден."
                      />
                      <button type="button" onClick={() => setManualVehicleConfiguration(true)} className="mt-3 text-sm font-bold text-navy hover:underline">
                        Не нашли свой двигатель? Указать параметры вручную
                      </button>
                    </div>
                  )}
                  {selectedEngineVariant && !manualVehicleConfiguration && (
                    <div className="border border-slate bg-sand p-4 md:col-span-2">
                      <p className="mb-2 text-xs font-bold uppercase tracking-wide text-stone">Выбранный автомобиль</p>
                      <p className="text-lg font-extrabold text-ink">{[selectedMake?.name, selectedModel?.name].filter(Boolean).join(' ')} {selectedYear}</p>
                      <p className="mt-2 text-sm font-semibold text-navy">{formatEngineVariant(selectedEngineVariant)}</p>
                      <p className="mt-2 text-xs leading-relaxed text-stone">Характеристики уточним по документам конкретного автомобиля перед покупкой.</p>
                    </div>
                  )}
                  {showManualKnownFields && (
                    <>
                      <div className="md:col-span-2">
                        <p className="text-sm text-stone">Не нашли нужную версию? Укажите параметры вручную.</p>
                      </div>
                      <CustomSelect label="Тип двигателя" value={knownManualEngineType} onChange={(value) => setKnownManualEngineType(value as ConsumerEngineType)} options={engineTypeOptions} />
                      {showKnownManualEngineVolume && <CustomSelect label="Объём двигателя" value={knownManualEngineVolume} onChange={setKnownManualEngineVolume} options={engineVolumeOptions} />}
                      <CustomSelect label="Привод" value={knownManualDrivetrain} onChange={setKnownManualDrivetrain} options={[{ value: '', label: 'Неважно' }, ...drivetrainOptions]} />
                    </>
                  )}
                  <TextField label="Комментарий / комплектация" value={comment} onChange={setComment} placeholder="Что важно проверить" />
                </div>
              ) : (
                <div className="mt-7 grid gap-5 md:grid-cols-2">
                  <CustomSelect label="Кузов" value={bodyType} onChange={setBodyType} options={[{ value: '', label: 'Неважно' }, ...bodyTypeOptions]} />
                  <CustomSelect label="Год от" value={discoveryYearFrom} onChange={handleDiscoveryYearChange} options={yearOptions} />
                  <CustomSelect label="Тип двигателя" value={discoveryEngineType} onChange={(value) => setDiscoveryEngineType(value as ConsumerEngineType)} options={engineTypeOptions} />
                  {showDiscoveryEngineVolume && <CustomSelect label="Объём двигателя" value={discoveryEngineVolume} onChange={setDiscoveryEngineVolume} options={engineVolumeOptions} />}
                  <CustomSelect label="Привод" value={discoveryDrivetrain} onChange={setDiscoveryDrivetrain} options={[{ value: '', label: 'Неважно' }, ...drivetrainOptions]} />
                  <div className="md:col-span-2">
                    <p className="mb-3 text-sm text-stone">Хотите точнее подобрать модель под сценарий?</p>
                    <Link href={buildSelectHref(budget, bodyType, discoveryDrivetrain)} className="text-sm font-bold text-navy hover:underline">Перейти в подбор автомобилей</Link>
                  </div>
                </div>
              )}

              <div className="mt-7 border-t border-slate pt-6">
                <p className="text-xs leading-relaxed text-stone">
                  Расчёт использует настроенный курс от {formatDate(operations.exchangeRates.eurToUsd?.effectiveAt)}. После выбора конкретного автомобиля AutoVed пересчитает обязательные платежи и схему оформления.
                </p>
              </div>
            </div>

            <ImportResultCard
              result={result}
              marketQuery={importMarketQuery(consumerInput)}
              budget={budget}
              mode={mode}
              intent={consumerIntent}
              vehicleTitle={activeScenario.vehicleIdentity}
              engineLabel={activeScenario.engineLabel}
              traceIntent={calculationTrace.intent}
              onLeadClick={openLeadModal}
              leadButtonRef={leadCtaRef}
            />
          </div>
        </div>
      </section>

      <ImportProcess />
      <TrustAndCosts />

      <section className="bg-navy py-14 md:py-16">
        <div className="mx-auto max-w-[1280px] px-5 text-center md:px-8">
          <h2 className="mb-4 text-3xl font-extrabold text-sand md:text-4xl">Не знаете, что выбрать?</h2>
          <p className="mx-auto mb-7 max-w-xl text-sm leading-relaxed text-sand/65">
            Подберём несколько вариантов под ваш сценарий, а затем можно вернуться к расчёту пригона.
          </p>
          <Link href={buildSelectHref(budget, bodyType, discoveryDrivetrain)} className="inline-block bg-sand px-6 py-3.5 text-sm font-bold text-navy">
            Подобрать автомобиль
          </Link>
        </div>
      </section>
      <LeadModal key={leadSnapshot?.createdAt ?? 'closed'} open={Boolean(leadSnapshot)} snapshot={leadSnapshot} initialComment={comment} onClose={closeLeadModal} />
    </main>
  )
}

function ImportResultCard({
  result,
  marketQuery,
  budget,
  mode,
  intent,
  vehicleTitle,
  engineLabel,
  traceIntent,
  onLeadClick,
  leadButtonRef,
}: {
  result: ReturnType<typeof calculateConsumerImportPlan>
  marketQuery?: ReturnType<typeof importMarketQuery>
  budget: number
  mode: ImportCalculationMode
  intent: ImportConsumerIntent
  vehicleTitle?: string
  engineLabel?: string
  traceIntent: ImportConsumerIntent
  onLeadClick: () => void
  leadButtonRef: RefObject<HTMLButtonElement | null>
}) {
  const state = getCustomerResultState(result, mode, intent)
  const missing = classifyMissingInputs(result.missingInputs, mode)
  const planning = result.planningEstimate
  const completeConcreteEstimate = mode === 'vehiclePrice' && result.confidence === 'verifiedEstimate' && result.missingInputs.length === 0
  const concreteRange = getConcreteTotalRange(result)
  const knownPart = getKnownCostPart(result)
  const showSpecificBudgetTarget = intent === 'budget_specific_vehicle' && planning
  const showDiscoveryTarget = intent === 'budget_discovery' && planning
  const customerRows = planning && mode === 'totalBudget'
    ? [
      { label: 'Автомобиль', range: planning.costRanges.vehicle },
      { label: result.auctionAndTransactionCosts.label, range: planning.costRanges.transaction },
      { label: 'Логистика', range: planning.costRanges.logistics },
      { label: result.customs.label, range: planning.costRanges.customs },
      { label: result.recyclingFee.label, range: planning.costRanges.recyclingFee },
      { label: result.service.label, range: planning.costRanges.service },
    ]
    : [
      { label: 'Стоимость автомобиля', value: result.vehicleAcquisition },
      { label: result.auctionAndTransactionCosts.label, value: result.auctionAndTransactionCosts.amount },
      { label: 'Логистика', value: result.logistics.amount, note: `${formatImportMoney(result.logistics.min)}–${formatImportMoney(result.logistics.max)}` },
      { label: result.customs.label, value: result.customs.amount, note: result.customs.status === 'calculated' ? 'по действующим правилам' : getCustomerComponentNote(result.customs.reason) },
      { label: result.recyclingFee.label, value: result.recyclingFee.amount, note: result.recyclingFee.status === 'calculated' ? 'по текущим ставкам' : result.recyclingFee.reason ?? 'требует уточнения' },
      { label: result.service.label, value: undefined, note: 'включено' },
    ]

  return (
    <aside className="border border-slate bg-snow p-6 md:p-7" data-calculation-intent={traceIntent}>
      <p className="mb-5 text-xs font-semibold uppercase tracking-[0.15em] text-stone">
        {state.label}
      </p>
      {vehicleTitle && intent !== 'budget_discovery' && (
        <div className="mb-5">
          <p className="text-lg font-extrabold text-ink">{vehicleTitle}</p>
          {engineLabel && <p className="mt-1 text-sm font-semibold text-navy">{engineLabel}</p>}
        </div>
      )}
      <div className="mb-6 border-b border-slate pb-6">
        <p className="mb-1 text-xs font-bold uppercase tracking-wide text-stone">
          {mode === 'totalBudget' ? 'Ваш бюджет под ключ' : completeConcreteEstimate ? 'Ориентировочно под ключ' : 'Известная часть расходов'}
        </p>
        <p className="text-4xl font-extrabold text-navy">
          {mode === 'totalBudget'
            ? formatImportMoney(budget)
            : completeConcreteEstimate
              ? formatMoneyRange(concreteRange.min, concreteRange.max)
              : formatImportMoney(knownPart)}
        </p>
        <p className="mt-2 text-sm text-stone">
          {state.description}
        </p>
      </div>
      <MarketReference query={marketQuery}/>
      {showDiscoveryTarget && (
        <div className="mb-6 bg-mist p-4">
          <p className="mb-1 text-xs font-bold uppercase tracking-wide text-stone">Ориентир для поиска</p>
          <p className="text-2xl font-extrabold text-ink">{formatMoneyRange(planning.safeSearchMin, planning.safeSearchMax)}</p>
          <p className="mt-2 text-xs leading-relaxed text-stone">В этом диапазоне разумно искать автомобиль, чтобы сохранить запас на доставку и обязательные платежи.</p>
        </div>
      )}
      {showSpecificBudgetTarget && (
        <div className="mb-6 bg-mist p-4">
          <p className="mb-1 text-xs font-bold uppercase tracking-wide text-stone">Целевая цена покупки</p>
          <p className="text-2xl font-extrabold text-ink">{formatMoneyRange(planning.safeSearchMin, planning.safeSearchMax)}</p>
          <p className="mt-2 text-xs leading-relaxed text-stone">Чтобы уложиться в общий бюджет, автомобиль такой конфигурации нужно найти примерно в этом диапазоне.</p>
          <p className="mt-2 text-xs leading-relaxed text-stone">Это не рыночная оценка модели. Фактическую доступность проверим при поиске вариантов.</p>
        </div>
      )}
      {mode === 'vehiclePrice' && !completeConcreteEstimate && (
        <div className="mb-6 border border-slate bg-sand p-4">
          <p className="mb-2 text-xs font-bold uppercase tracking-wide text-stone">Не учтено</p>
          <p className="text-xs leading-relaxed text-stone">Итог под ключ пересчитаем после уточнения параметров.</p>
        </div>
      )}
      {missing.customer.length > 0 && (
        <div className="mb-6 border border-slate bg-sand p-4">
          <p className="mb-2 text-xs font-bold uppercase tracking-wide text-stone">Нужно уточнить</p>
          <p className="mb-3 text-xs leading-relaxed text-stone">Для более точного расчёта укажите:</p>
          <div className="flex flex-wrap gap-2">
            {missing.customer.map((item) => (
              <span key={item} className="border border-slate px-2.5 py-1 text-xs font-semibold text-stone">{item}</span>
            ))}
          </div>
        </div>
      )}
      {missing.specialist && (
        <div className="mb-6 border border-slate bg-sand p-4">
          <p className="text-xs leading-relaxed text-stone">
            Некоторые параметры сделки уточнит AutoVed перед покупкой. Проверим схему оформления, таможенный статус и обязательные платежи для конкретного автомобиля.
          </p>
        </div>
      )}
      <div className="mb-6 space-y-3">
        {customerRows.map((row) => (
          <div key={row.label} className="flex items-start justify-between gap-4">
            <div>
              <p className="text-sm text-stone">{row.label}</p>
              {'note' in row && row.note && <p className="text-xs text-stone/60">{row.note}</p>}
            </div>
            <p className="text-right text-sm font-semibold text-ink">
              {'range' in row ? formatPlanningRange(row.range) : row.value ? `~${formatImportMoney(row.value)}` : row.note === 'включено' ? 'включено' : 'уточняется'}
            </p>
          </div>
        ))}
      </div>
      <div className="border-t border-slate pt-4">
        <p className="mb-3 text-xs font-bold uppercase tracking-wide text-stone">Как рассчитано</p>
        <ul className="space-y-2">
          {(planning?.assumptions ?? result.assumptions).slice(0, 3).map((item) => (
            <li key={item} className="text-xs leading-relaxed text-stone">{item}</li>
          ))}
        </ul>
        <p className="mt-3 text-xs leading-relaxed text-stone">Использованы действующие правила ЕАЭС и Беларуси для расчёта обязательных платежей.</p>
        <p className="mt-4 text-xs leading-relaxed text-stone">{result.disclaimers[0]}</p>
      </div>
      <button
        ref={leadButtonRef}
        type="button"
        onClick={onLeadClick}
        className="mt-6 w-full bg-navy px-5 py-3.5 text-sm font-bold text-sand hover:bg-navy-dark focus:outline-none focus:ring-2 focus:ring-navy/25"
      >
        Получить расчёт и варианты
      </button>
    </aside>
  )
}

function ImportProcess() {
  return (
    <section className="bg-mist py-14 md:py-20">
      <div className="mx-auto max-w-[1280px] px-5 md:px-8">
        <div className="mb-10">
          <span className="mb-3 block text-[11px] font-semibold uppercase tracking-[0.18em] text-stone">Процесс</span>
          <h2 className="text-3xl font-extrabold text-ink">Как всё устроено</h2>
        </div>
        <div className="grid gap-px border border-slate bg-slate sm:grid-cols-2 lg:grid-cols-3">
          {processSteps.map((step) => (
            <div key={step.n} className="bg-mist p-5 md:p-6">
              <div className="mb-5 flex items-center justify-between gap-4">
                <span className="text-[11px] font-bold uppercase tracking-widest text-navy">{step.n}</span>
                <span className="h-px flex-1 bg-navy/20" />
              </div>
              <h3 className="mb-2 text-sm font-extrabold text-ink">{step.t}</h3>
              <p className="text-xs leading-relaxed text-stone">{step.d}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

function TrustAndCosts() {
  return (
    <section className="bg-snow py-14 md:py-20">
      <div className="mx-auto grid max-w-[1280px] gap-10 px-5 md:px-8 lg:grid-cols-2">
        <div>
          <span className="mb-3 block text-[11px] font-semibold uppercase tracking-[0.18em] text-stone">До покупки проверяем</span>
          <h2 className="mb-5 text-3xl font-extrabold text-ink">Что проверяем, а не обещаем вслепую</h2>
          <div className="divide-y divide-slate border-y border-slate">
            {['VIN и историю', 'документы', 'комплектацию', 'доступные сведения о состоянии', 'структуру сделки и расчёт до покупки'].map((item) => (
              <div key={item} className="py-4 text-sm font-semibold text-ink">{item}</div>
            ))}
          </div>
        </div>
        <div>
          <span className="mb-3 block text-[11px] font-semibold uppercase tracking-[0.18em] text-stone">Цена под ключ</span>
          <h2 className="mb-5 text-3xl font-extrabold text-ink">Из чего складывается расчёт</h2>
          <div className="space-y-4">
            {['стоимость автомобиля', 'аукционные / сделочные расходы', 'логистика', 'таможенные и обязательные платежи', 'организация сделки и сопровождение'].map((item) => (
              <div key={item} className="border border-slate bg-sand p-4 text-sm font-semibold text-ink">{item}</div>
            ))}
          </div>
          <p className="mt-5 text-sm leading-relaxed text-stone">
            Итог может измениться из-за конкретного автомобиля, аукционной цены, курса валют, местонахождения, логистики, таможенных платежей и структуры сделки. Финальный расчёт согласуется до покупки.
          </p>
        </div>
      </div>
    </section>
  )
}

function Segmented({ label, value, options, onChange }: { label: string; value: string; options: string[][]; onChange: (value: string) => void }) {
  return (
    <div>
      <p className="mb-3 text-xs font-bold uppercase tracking-wide text-stone">{label}</p>
      <div className="flex flex-wrap gap-2">
        {options.map(([optionValue, optionLabel]) => (
          <button
            key={optionValue}
            type="button"
            onClick={() => onChange(optionValue)}
            className={`border px-4 py-3 text-sm font-semibold ${value === optionValue ? 'border-navy bg-navy text-sand' : 'border-slate bg-snow text-ink hover:border-ink'}`}
          >
            {optionLabel}
          </button>
        ))}
      </div>
    </div>
  )
}

function NumberField({ label, value, min, max, step, onChange }: { label: string; value: number; min: number; max: number; step: number; onChange: (value: number) => void }) {
  const fieldId = useId()
  return (
    <div>
      <label htmlFor={fieldId} className="mb-2 block text-xs font-semibold uppercase tracking-wide text-stone">{label}</label>
      <input id={fieldId}
        type="number"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(event) => onChange(Number(event.target.value))}
        className="mb-3 w-full border border-slate bg-snow px-4 py-3 text-lg font-extrabold text-ink focus:border-navy focus:outline-none"
      />
      <input aria-label="Ползунок суммы" type="range" min={min} max={max} step={step} value={value} onChange={(event) => onChange(Number(event.target.value))} className="w-full accent-navy" />
    </div>
  )
}

function TextField({ label, value, onChange, placeholder, inputMode }: { label: string; value: string; onChange: (value: string) => void; placeholder?: string; inputMode?: 'numeric' | 'text' }) {
  const fieldId = useId()
  return (
    <div>
      <label htmlFor={fieldId} className="mb-2 block text-xs font-semibold uppercase tracking-wide text-stone">{label}</label>
      <input id={fieldId}
        type="text"
        inputMode={inputMode}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        className="w-full border border-slate bg-snow px-4 py-3 text-sm font-semibold text-ink placeholder:text-stone/50 focus:border-navy focus:outline-none"
      />
    </div>
  )
}

function buildSelectHref(budget: number, bodyType?: string, drivetrain?: string) {
  const params = new URLSearchParams()
  if (budget) params.set('budget', String(budget))
  if (bodyType) params.set('body', bodyType)
  if (drivetrain) params.set('drivetrain', drivetrain)
  const query = params.toString()
  return query ? `/select?${query}` : '/select'
}

function getInitialQuery() {
  if (typeof window === 'undefined') return {} as Record<string, string>
  return Object.fromEntries(new URLSearchParams(window.location.search).entries())
}

function getCustomerResultState(result: ReturnType<typeof calculateConsumerImportPlan>, mode: ImportCalculationMode, intent: ImportConsumerIntent) {
  if (intent === 'budget_specific_vehicle') {
    return {
      label: 'Предварительный ориентир',
      description: result.planningEstimate
        ? 'Это целевая цена покупки для выбранной конфигурации, а не оценка её рыночной доступности.'
        : 'Для ориентира по выбранной конфигурации нужно уточнить параметры автомобиля.',
    }
  }
  if (intent === 'budget_discovery') {
    return {
      label: 'Предварительный ориентир',
      description: result.planningEstimate
        ? 'Это ориентир для поиска, а не финальная калькуляция конкретного автомобиля.'
        : 'Точный бюджет закупки зависит от конкретного автомобиля. После подбора варианта мы пересчитаем таможенные и обязательные платежи.',
    }
  }
  if (intent === 'known_price_discovery') {
    return {
      label: 'Ориентировочный расчёт',
      description: 'Считаем автомобиль с указанной ценой как общий сценарий, без конкретной модели.',
    }
  }
  if (result.confidence === 'verifiedEstimate') {
    return {
      label: 'Ориентировочный расчёт',
      description: 'Расчёт сделан по известным параметрам автомобиля и настроенному курсу.',
    }
  }
  return {
    label: 'Нужно уточнить параметры',
    description: 'Часть платежей проверим по документам конкретного автомобиля перед покупкой.',
  }
}

function classifyMissingInputs(inputs: string[], mode: ImportCalculationMode) {
  const customerLabels: Record<string, string> = {
    vehiclePrice: 'стоимость автомобиля',
    engineCapacity: 'объём двигателя',
  }
  const customer = inputs
    .filter((input) => input === 'engineCapacity' || (mode === 'vehiclePrice' && input === 'vehiclePrice'))
    .map((input) => customerLabels[input])
    .filter(Boolean)
  const specialist = inputs.some((input) => !['engineCapacity', 'vehiclePrice'].includes(input))
  return { customer: [...new Set(customer)], specialist }
}

function getCustomerComponentNote(reason?: string) {
  if (!reason) return 'уточняется'
  if (reason.includes('Возрастную категорию')) return reason
  if (reason.includes('статус')) return 'Таможенный статус автомобиля проверим перед покупкой.'
  if (reason.includes('сделк') || reason.includes('классификац')) return 'Схему оформления и обязательные платежи уточнит специалист AutoVed.'
  return 'уточняется'
}

function formatDate(value?: string) {
  if (!value) return 'текущей настройки'
  return new Intl.DateTimeFormat('ru-RU').format(new Date(`${value}T00:00:00Z`))
}

function formatMoneyRange(min?: number, max?: number) {
  if (typeof min !== 'number' || typeof max !== 'number') return 'уточняется'
  return min === max ? `~${formatImportMoney(min)}` : `~${formatImportMoney(min)}–${formatImportMoney(max)}`
}

function formatPlanningRange(range: { min?: number; max?: number; label?: string }) {
  if (range.label) return range.label
  return formatMoneyRange(range.min, range.max)
}

function getConcreteTotalRange(result: ReturnType<typeof calculateConsumerImportPlan>) {
  if (result.totalRange) return result.totalRange
  const base = result.estimatedTotal ?? 0
  const estimate = result.logistics.amount ?? 0
  return {
    min: Math.max(0, base - estimate + (result.logistics.min ?? estimate)),
    max: Math.max(0, base - estimate + (result.logistics.max ?? estimate)),
  }
}

function getKnownCostPart(result: ReturnType<typeof calculateConsumerImportPlan>) {
  if (result.vehicleAcquisition && result.estimatedTotal) return result.estimatedTotal
  const values = [
    result.vehicleAcquisition,
    result.auctionAndTransactionCosts.amount,
    result.logistics.amount,
    result.service.amount,
    result.customs.status === 'calculated' ? result.customs.amount : undefined,
    result.recyclingFee.status === 'calculated' ? result.recyclingFee.amount : undefined,
  ]
  return values.reduce<number>((sum, value) => sum + (value ?? 0), 0)
}
