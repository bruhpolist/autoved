"use client";

import Link from 'next/link'
import { useMemo, useRef, useState } from 'react'
import LeadModal from '@/components/leads/LeadModal'
import VehicleImage from '@/components/vehicles/VehicleImage'
import { buildCompareUrl } from '@/lib/domain/comparison/compare'
import { createSelectionLeadSnapshot } from '@/lib/domain/leads/snapshots'
import type { SelectionLeadSnapshot } from '@/lib/domain/leads/types'
import {
  bodyTypeOptions,
  budgetOptions,
  drivetrainOptions,
  environmentOptions,
  formatProfileSummary,
  fuelTypeOptions,
  maximumMileageOptions,
  mileageOptions,
  minimumYearOptions,
  priorityOptions,
  transmissionOptions,
  usageOptions,
} from '@/lib/domain/selection/questionnaire'
import { recommendVehicles } from '@/lib/domain/selection/recommend'
import type {
  SelectionAnnualMileage,
  SelectionEnvironment,
  SelectionPriority,
  SelectionProfile,
  SelectionUsage,
  VehicleRecommendation,
} from '@/lib/domain/selection/types'
import {
  formatBodyType,
  formatDrivetrain,
  formatMileage,
  formatTransmission,
  formatVehiclePrice,
  formatVehicleTitle,
} from '@/lib/domain/vehicles/formatters'
import type {
  BodyType,
  DrivetrainType,
  FuelType,
  TransmissionType,
  Vehicle,
} from '@/lib/domain/vehicles/types'

type Step = 0 | 1 | 2 | 3 | 4

interface SelectionAnswers {
  budgetMax?: number
  budgetTarget?: number
  usage?: SelectionUsage
  annualMileage?: SelectionAnnualMileage
  environment?: SelectionEnvironment
  priorities: SelectionPriority[]
  bodyTypes: BodyType[]
  drivetrain?: DrivetrainType
  transmission?: TransmissionType
  fuelTypes: FuelType[]
  minimumYear?: number
  maximumMileage?: number
}

const initialAnswers: SelectionAnswers = {
  priorities: [],
  bodyTypes: [],
  fuelTypes: [],
}

const stepLabels = ['Бюджет', 'Использование', 'Поездки', 'Приоритеты', 'Требования']

export default function SelectionExperience({ inventory }: { inventory: Vehicle[] }) {
  const [step, setStep] = useState<Step>(0)
  const [answers, setAnswers] = useState<SelectionAnswers>(initialAnswers)
  const [done, setDone] = useState(false)
  const [selectedCompareIds, setSelectedCompareIds] = useState<string[]>([])
  const [leadSnapshot, setLeadSnapshot] = useState<SelectionLeadSnapshot | undefined>()
  const leadButtonRef = useRef<HTMLButtonElement>(null)

  const profile = useMemo(() => buildProfile(answers), [answers])
  const result = useMemo(() => profile ? recommendVehicles(profile, inventory, 4) : null, [profile, inventory])
  const displayedRecommendations = result?.recommendations.length ? result.recommendations : result?.nearMatches ?? []
  const selectedVehicles = displayedRecommendations
    .map((recommendation) => recommendation.vehicle)
    .filter((vehicle) => selectedCompareIds.includes(vehicle.id))

  const canNext = canProceed(step, answers)
  const goNext = () => {
    if (!canNext) return
    if (step < 4) setStep((step + 1) as Step)
    else setDone(true)
  }
  const goBack = () => {
    if (step > 0) setStep((step - 1) as Step)
  }
  const restart = () => {
    setAnswers(initialAnswers)
    setSelectedCompareIds([])
    setStep(0)
    setDone(false)
  }
  const edit = () => {
    setDone(false)
    setSelectedCompareIds([])
  }
  const toggleCompare = (vehicleId: string) => {
    setSelectedCompareIds((current) => {
      if (current.includes(vehicleId)) return current.filter((id) => id !== vehicleId)
      if (current.length >= 3) return current
      return [...current, vehicleId]
    })
  }
  const closeLeadModal = () => {
    setLeadSnapshot(undefined)
    leadButtonRef.current?.focus()
  }

  if (done && profile && result) {
    const exactCount = result.recommendations.length
    return (
      <main className="min-h-screen bg-sand pt-16">
        <section className="py-12 md:py-16">
          <div className="mx-auto max-w-[1280px] px-5 md:px-8">
            <div className="mb-8 grid gap-6 lg:grid-cols-[minmax(0,1fr)_390px] lg:items-end">
              <div>
                <span className="mb-3 block text-[11px] font-semibold uppercase tracking-[0.18em] text-stone">
                  Под ваш сценарий
                </span>
                <h1 className="mb-3 text-3xl font-extrabold tracking-tight text-ink md:text-5xl">
                  Автомобили, которые разумно рассмотреть
                </h1>
                <p className="max-w-2xl text-sm leading-relaxed text-stone md:text-base">
                  Результат построен по текущему наличию AutoVed: сначала проверяем обязательные требования, затем упорядочиваем варианты по сценарию, бюджету и приоритетам.
                </p>
              </div>
              <div className="border border-slate bg-snow p-5">
                <p className="mb-4 text-[10px] font-bold uppercase tracking-[0.16em] text-stone">Ваши параметры</p>
                <p className="mb-2 text-[10px] font-bold uppercase tracking-wide text-stone/70">Сценарий</p>
                <div className="mb-4 flex flex-wrap gap-2">
                  {formatProfileSummary(profile).map((item) => (
                    <span key={item} className="border border-slate px-3 py-1.5 text-xs font-semibold text-stone">
                      {item}
                    </span>
                  ))}
                </div>
                <p className="mb-2 text-[10px] font-bold uppercase tracking-wide text-stone/70">Требования</p>
                <div className="mb-5 flex flex-wrap gap-2">
                  <SummaryPill tone="hard">до ${profile.budget.max.toLocaleString('ru-RU')}</SummaryPill>
                  {profile.requirements.drivetrain && <SummaryPill tone="hard">{formatDrivetrain(profile.requirements.drivetrain)}</SummaryPill>}
                  {profile.requirements.transmission && <SummaryPill tone="hard">{formatTransmission(profile.requirements.transmission)}</SummaryPill>}
                  {profile.requirements.minimumYear && <SummaryPill tone="hard">от {profile.requirements.minimumYear}</SummaryPill>}
                  {profile.requirements.maximumMileage && <SummaryPill tone="hard">до {formatMileage(profile.requirements.maximumMileage)}</SummaryPill>}
                  {!hasHardRequirements(profile) && <span className="text-xs font-semibold text-stone/60">Дополнительные требования не указаны</span>}
                </div>
                <button onClick={edit} className="text-xs font-bold text-navy hover:underline">
                  Изменить параметры
                </button>
              </div>
            </div>

            {exactCount === 1 && (
              <div className="mb-6 border border-slate bg-snow px-5 py-4 text-sm text-stone">
                В наличии нашли один вариант, который проходит обязательные требования.
              </div>
            )}

            {inventory.length === 0 ? (
              <EmptyInventory />
            ) : result.recommendations.length > 0 ? (
              <RecommendationList
                recommendations={result.recommendations}
                selectedCompareIds={selectedCompareIds}
                onToggleCompare={toggleCompare}
              />
            ) : (
              <NoExactMatches result={result} profile={profile} selectedCompareIds={selectedCompareIds} onToggleCompare={toggleCompare} />
            )}

            {selectedVehicles.length >= 2 && (
              <div className="sticky bottom-4 z-30 mt-8 flex justify-center">
                <Link href={buildCompareUrl(selectedVehicles)} className="bg-navy px-6 py-3 text-sm font-bold text-sand shadow-lg shadow-pitch/15">
                  Сравнить выбранные ({selectedVehicles.length})
                </Link>
              </div>
            )}

            <ImportFallback profile={profile} exactCount={exactCount} />

            <div className="mt-8 flex flex-wrap gap-3">
              <button onClick={restart} className="border border-slate px-5 py-3 text-sm font-bold text-ink hover:border-ink">
                Начать заново
              </button>
              <button
                ref={leadButtonRef}
                type="button"
                onClick={() => setLeadSnapshot(createSelectionLeadSnapshot(profile, result))}
                className="border border-slate px-5 py-3 text-sm font-bold text-ink hover:border-ink"
              >
                Получить варианты
              </button>
            </div>
          </div>
        </section>
        <LeadModal
          key={leadSnapshot?.capturedAt ?? 'closed'}
          open={Boolean(leadSnapshot)}
          snapshot={leadSnapshot}
          heading="Ваш запрос по подбору"
          supportingCopy="Передадим специалисту параметры подбора и текущие рекомендации."
          onClose={closeLeadModal}
        />
      </main>
    )
  }

  return (
    <main className="min-h-screen bg-sand pt-16">
      <div className="border-b border-slate bg-snow">
        <div className="mx-auto max-w-[1180px] px-5 md:px-8">
          <div className="flex overflow-x-auto py-4">
            {stepLabels.map((label, index) => (
              <div key={label} className="mr-6 flex shrink-0 items-center gap-2 border-r border-slate pr-6 last:mr-0 last:border-r-0">
                <span className={`flex h-6 w-6 items-center justify-center text-xs font-bold ${index <= step ? 'bg-navy text-sand' : 'border border-slate text-stone'}`}>
                  {index < step ? '✓' : index + 1}
                </span>
                <span className={`text-xs font-semibold ${index === step ? 'text-ink' : 'text-stone'}`}>
                  {label}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <section className="py-10 md:py-16">
        <div className="mx-auto max-w-[1180px] px-5 md:px-8">
          <div className="grid gap-10 lg:grid-cols-[minmax(0,820px)_280px] lg:gap-16">
            <div>
              <span className="mb-3 block text-[11px] font-semibold uppercase tracking-[0.18em] text-stone">
                Шаг {step + 1} из {stepLabels.length}
              </span>
              <StepContent answers={answers} step={step} setAnswers={setAnswers} />
              <div className="mt-9 flex gap-3">
                {step > 0 && (
                  <button onClick={goBack} className="border border-slate px-6 py-3 text-sm font-semibold text-ink hover:border-ink">
                    Назад
                  </button>
                )}
                <button
                  onClick={goNext}
                  disabled={!canNext}
                  className={`px-8 py-3 text-sm font-bold ${canNext ? 'bg-navy text-sand hover:bg-navy-dark' : 'cursor-not-allowed bg-mist text-stone'}`}
                >
                  {step < 4 ? 'Продолжить' : 'Показать варианты'}
                </button>
              </div>
            </div>

            <aside className="hidden border-l border-slate pl-10 lg:block">
              <ContextPanel step={step} />
            </aside>
          </div>
        </div>
      </section>
    </main>
  )
}

function StepContent({
  answers,
  step,
  setAnswers,
}: {
  answers: SelectionAnswers
  step: Step
  setAnswers: (updater: SelectionAnswers | ((current: SelectionAnswers) => SelectionAnswers)) => void
}) {
  if (step === 0) {
    return (
      <>
        <h1 className="mb-3 text-3xl font-extrabold tracking-tight text-ink md:text-4xl">Какой максимальный бюджет?</h1>
        <p className="mb-8 max-w-2xl text-stone">Это жёсткое ограничение: автомобили дороже лимита не попадут в точные совпадения.</p>
        <div className="grid gap-3 sm:grid-cols-2">
          {budgetOptions.map((option) => (
            <OptionButton
              key={option.label}
              active={answers.budgetMax === option.max}
              onClick={() => setAnswers((current) => ({ ...current, budgetMax: option.max, budgetTarget: option.target }))}
              title={option.label}
            />
          ))}
        </div>
      </>
    )
  }

  if (step === 1) {
    return (
      <>
        <h1 className="mb-3 text-3xl font-extrabold tracking-tight text-ink md:text-4xl">Как будете использовать автомобиль?</h1>
        <p className="mb-8 max-w-2xl text-stone">Выберите основной сценарий. Это предпочтение, а не жёсткий фильтр.</p>
        <div className="grid gap-3 sm:grid-cols-2">
          {usageOptions.map((option) => (
            <OptionButton
              key={option.value}
              active={answers.usage === option.value}
              onClick={() => setAnswers((current) => ({ ...current, usage: option.value }))}
              title={option.label}
              description={option.description}
            />
          ))}
        </div>
      </>
    )
  }

  if (step === 2) {
    return (
      <>
        <h1 className="mb-3 text-3xl font-extrabold tracking-tight text-ink md:text-4xl">Где и сколько будете ездить?</h1>
        <p className="mb-8 max-w-2xl text-stone">Пробег и среда помогают оценить тип двигателя и примерные расходы владения.</p>
        <div className="mb-8">
          <p className="mb-3 text-xs font-bold uppercase tracking-wide text-stone">Годовой пробег</p>
          <div className="flex flex-wrap gap-3">
            {mileageOptions.map((option) => (
              <PillButton key={option.value} active={answers.annualMileage === option.value} onClick={() => setAnswers((current) => ({ ...current, annualMileage: option.value }))}>
                {option.label}
              </PillButton>
            ))}
          </div>
        </div>
        <div>
          <p className="mb-3 text-xs font-bold uppercase tracking-wide text-stone">Среда</p>
          <div className="flex flex-wrap gap-3">
            {environmentOptions.map((option) => (
              <PillButton key={option.value} active={answers.environment === option.value} onClick={() => setAnswers((current) => ({ ...current, environment: option.value }))}>
                {option.label}
              </PillButton>
            ))}
          </div>
        </div>
      </>
    )
  }

  if (step === 3) {
    return (
      <>
        <h1 className="mb-3 text-3xl font-extrabold tracking-tight text-ink md:text-4xl">Что для вас важнее?</h1>
        <p className="mb-8 max-w-2xl text-stone">Выберите до трёх приоритетов. Они влияют на порядок и объяснения, но не отсекают автомобили.</p>
        <div className="flex flex-wrap gap-3">
          {priorityOptions.map((option) => (
            <PillButton
              key={option.value}
              active={answers.priorities.includes(option.value)}
              disabled={!answers.priorities.includes(option.value) && answers.priorities.length >= 3}
              onClick={() => setAnswers((current) => toggleArray(current, 'priorities', option.value, 3))}
            >
              {option.label}
            </PillButton>
          ))}
        </div>
      </>
    )
  }

  return (
    <>
      <h1 className="mb-3 text-3xl font-extrabold tracking-tight text-ink md:text-4xl">Есть обязательные требования?</h1>
      <p className="mb-8 max-w-2xl text-stone">Эти параметры работают как жёсткие фильтры. Если поле не важно, оставьте его пустым.</p>
      <RequirementGroup title="Кузов">
        {bodyTypeOptions.map((option) => (
          <PillButton key={option.value} active={answers.bodyTypes.includes(option.value)} onClick={() => setAnswers((current) => toggleArray(current, 'bodyTypes', option.value))}>
            {option.label}
          </PillButton>
        ))}
      </RequirementGroup>
      <RequirementGroup title="Привод">
        {drivetrainOptions.map((option) => (
          <PillButton key={option.value} active={answers.drivetrain === option.value} onClick={() => setAnswers((current) => ({ ...current, drivetrain: current.drivetrain === option.value ? undefined : option.value }))}>
            {option.label}
          </PillButton>
        ))}
      </RequirementGroup>
      <RequirementGroup title="Коробка">
        {transmissionOptions.map((option) => (
          <PillButton key={option.value} active={answers.transmission === option.value} onClick={() => setAnswers((current) => ({ ...current, transmission: current.transmission === option.value ? undefined : option.value }))}>
            {option.label}
          </PillButton>
        ))}
      </RequirementGroup>
      <RequirementGroup title="Тип топлива">
        {fuelTypeOptions.map((option) => (
          <PillButton key={option.value} active={answers.fuelTypes.includes(option.value)} onClick={() => setAnswers((current) => toggleArray(current, 'fuelTypes', option.value))}>
            {option.label}
          </PillButton>
        ))}
      </RequirementGroup>
      <RequirementGroup title="Минимальный год">
        {minimumYearOptions.map((option) => (
          <PillButton key={option.value} active={answers.minimumYear === option.value} onClick={() => setAnswers((current) => ({ ...current, minimumYear: current.minimumYear === option.value ? undefined : option.value }))}>
            {option.label}
          </PillButton>
        ))}
      </RequirementGroup>
      <RequirementGroup title="Максимальный пробег">
        {maximumMileageOptions.map((option) => (
          <PillButton key={option.value} active={answers.maximumMileage === option.value} onClick={() => setAnswers((current) => ({ ...current, maximumMileage: current.maximumMileage === option.value ? undefined : option.value }))}>
            {option.label}
          </PillButton>
        ))}
      </RequirementGroup>
    </>
  )
}

function RecommendationList({
  recommendations,
  selectedCompareIds,
  onToggleCompare,
}: {
  recommendations: VehicleRecommendation[]
  selectedCompareIds: string[]
  onToggleCompare: (id: string) => void
}) {
  return (
    <div className="space-y-5">
      {recommendations.map((recommendation, index) => (
        <RecommendationCard
          key={recommendation.vehicle.id}
          recommendation={recommendation}
          emphasized={index === 0}
          selectedCompareIds={selectedCompareIds}
          onToggleCompare={onToggleCompare}
        />
      ))}
    </div>
  )
}

function RecommendationCard({
  recommendation,
  emphasized,
  selectedCompareIds,
  onToggleCompare,
}: {
  recommendation: VehicleRecommendation
  emphasized?: boolean
  selectedCompareIds: string[]
  onToggleCompare: (id: string) => void
}) {
  const vehicle = recommendation.vehicle
  const selected = selectedCompareIds.includes(vehicle.id)
  const disabled = selectedCompareIds.length >= 3 && !selected
  const isPrimaryExact = Boolean(emphasized && !recommendation.isNearMatch)

  return (
    <article className={`grid overflow-hidden border bg-snow ${isPrimaryExact ? 'border-t-4 border-t-navy' : 'border-slate'} md:grid-cols-[300px_1fr] ${isPrimaryExact ? 'md:grid-cols-[390px_1fr]' : ''}`}>
      <VehicleImage vehicle={vehicle} className={`aspect-[16/10] overflow-hidden bg-mist md:aspect-auto ${isPrimaryExact ? 'md:min-h-[330px]' : 'md:min-h-[270px]'}`} />
      <div className={isPrimaryExact ? 'p-5 md:p-8' : 'p-5 md:p-6'}>
        <div className="mb-3 flex flex-wrap gap-2">
          <span className={`${isPrimaryExact ? 'bg-navy px-3 py-1.5 text-sand' : 'bg-navy/8 px-2.5 py-1 text-navy'} text-xs font-bold`}>
            {recommendation.isNearMatch ? 'Ближайший вариант' : isPrimaryExact ? 'Наиболее подходит под ваши параметры' : 'Стоит рассмотреть'}
          </span>
          <span className="border border-slate px-2.5 py-1 text-xs font-semibold text-stone">
            В наличии · {vehicle.availability.location ?? 'локация уточняется'}
          </span>
        </div>
        {isPrimaryExact && recommendation.reasons.length > 0 && (
          <div className="mb-5 border-l-2 border-navy pl-4">
            <p className="mb-2 text-[10px] font-bold uppercase tracking-wide text-stone">Почему поднялся выше</p>
            <ul className="space-y-1.5">
              {recommendation.reasons.slice(0, 3).map((reason) => (
                <li key={reason} className="text-sm leading-relaxed text-stone">{reason}</li>
              ))}
            </ul>
          </div>
        )}
        <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className={`${isPrimaryExact ? 'text-3xl' : 'text-2xl'} font-extrabold text-ink`}>{formatVehicleTitle(vehicle)}</h2>
            <p className="mt-1 text-sm text-stone">
              {vehicle.identity.year} · {formatMileage(vehicle.specification.mileage)} · {vehicle.specification.engine}
            </p>
          </div>
          <div className="text-left sm:text-right">
            <p className="text-2xl font-extrabold text-navy">{formatVehiclePrice(vehicle)}</p>
            {recommendation.ownershipEstimate && (
              <p className="mt-1 text-xs font-semibold text-stone">≈ {recommendation.ownershipEstimate.total} BYN/мес.</p>
            )}
          </div>
        </div>
        <div className="mb-5 grid gap-3 text-xs sm:grid-cols-4">
          <Fact label="Кузов" value={formatBodyType(vehicle.specification.bodyType, vehicle.specification.bodyTypeLabel)} />
          <Fact label="Привод" value={formatDrivetrain(vehicle.specification.drivetrain)} />
          <Fact label="КПП" value={formatTransmission(vehicle.specification.transmission, vehicle.specification.transmissionLabel)} />
          <Fact label="Владение" value={recommendation.ownershipEstimate ? `≈ ${recommendation.ownershipEstimate.total} BYN/мес.` : 'Уточняется'} />
        </div>
        <div className="mb-5 grid gap-5 lg:grid-cols-2">
          <ReasonBlock title={recommendation.isNearMatch ? 'Что совпадает' : 'Почему рассматриваем'} items={recommendation.reasons} />
          <ReasonBlock title="Что учитывать" items={recommendation.considerations.length ? recommendation.considerations : ['Явных ограничений по выбранному профилю не найдено.']} />
        </div>
        <div className="flex flex-wrap gap-3">
          <Link href={`/cars/${vehicle.slug}`} className="bg-navy px-4 py-2.5 text-xs font-bold text-sand hover:bg-navy-dark">
            Подробнее
          </Link>
          <button
            onClick={() => onToggleCompare(vehicle.id)}
            disabled={disabled}
            className={`border px-4 py-2.5 text-xs font-bold ${selected ? 'border-navy bg-navy text-sand' : disabled ? 'cursor-not-allowed border-slate text-stone/40' : 'border-slate text-ink hover:border-ink'}`}
          >
            {selected ? 'Выбрано для сравнения' : 'Сравнить'}
          </button>
        </div>
      </div>
    </article>
  )
}

function NoExactMatches({
  result,
  profile,
  selectedCompareIds,
  onToggleCompare,
}: {
  result: NonNullable<ReturnType<typeof recommendVehicles>>
  profile: SelectionProfile
  selectedCompareIds: string[]
  onToggleCompare: (id: string) => void
}) {
  return (
    <>
      <div className="mb-6 border border-slate bg-snow p-6 md:p-8">
        <h2 className="mb-3 text-2xl font-extrabold text-ink">В наличии сейчас нет точного совпадения</h2>
        <p className="mb-4 max-w-2xl text-sm leading-relaxed text-stone">
          Мы не игнорируем обязательные требования. Ниже показаны ближайшие варианты и явно указано, какие условия не совпали.
        </p>
        {result.rejectedConstraintSummary.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {result.rejectedConstraintSummary.map((item) => (
              <span key={item} className="border border-slate px-3 py-1.5 text-xs font-semibold text-stone">
                Ограничение: {item}
              </span>
            ))}
          </div>
        )}
      </div>
      <RecommendationList recommendations={result.nearMatches} selectedCompareIds={selectedCompareIds} onToggleCompare={onToggleCompare} />
      <div className="mt-6 border border-slate bg-snow p-6">
        <h3 className="mb-2 font-extrabold text-ink">Привезти под заказ</h3>
        <p className="mb-4 text-sm leading-relaxed text-stone">
          Можно искать автомобиль под эти параметры в Европе и России, не ограничиваясь текущим наличием.
        </p>
        <Link href={buildImportHref(profile)} className="inline-block bg-navy px-5 py-3 text-sm font-bold text-sand">
          Рассчитать пригон
        </Link>
      </div>
    </>
  )
}

function EmptyInventory() {
  return (
    <div className="border border-slate bg-snow p-6 md:p-8">
      <h2 className="mb-3 text-2xl font-extrabold text-ink">Сейчас нет автомобилей в наличии</h2>
      <p className="mb-5 max-w-2xl text-sm leading-relaxed text-stone">
        Подбор не может построить рекомендации без inventory, но можно обсудить привоз под ваш бюджет.
      </p>
      <div className="flex flex-wrap gap-3">
        <Link href="/import" className="bg-navy px-5 py-3 text-sm font-bold text-sand">Рассчитать пригон</Link>
        <a href="https://t.me/autoved" target="_blank" rel="noopener noreferrer" className="border border-slate px-5 py-3 text-sm font-bold text-ink">Написать в Telegram</a>
      </div>
    </div>
  )
}

function ImportFallback({ profile, exactCount }: { profile: SelectionProfile; exactCount: number }) {
  return (
    <div className="mt-10 border border-slate bg-mist p-6 md:flex md:items-center md:justify-between md:gap-8 md:p-8">
      <div>
        <h3 className="mb-2 text-xl font-extrabold text-ink">Не нашли точного варианта в наличии?</h3>
        <p className="text-sm leading-relaxed text-stone">
          {exactCount === 1
            ? 'В наличии есть один точный вариант. Если хочется шире выбор, можем искать автомобиль под ваши параметры в Европе и России.'
            : 'Текущее наличие — только один путь. Можем искать автомобиль под ваши параметры в Европе и России.'}
        </p>
      </div>
      <Link href={buildImportHref(profile)} className="mt-5 inline-block bg-navy px-5 py-3 text-sm font-bold text-sand md:mt-0">
        Рассчитать пригон
      </Link>
    </div>
  )
}

function ContextPanel({ step }: { step: Step }) {
  const content = [
    ['Почему бюджет первый', 'Максимальный бюджет является жёстким ограничением. Мы не будем выдавать автомобиль дороже лимита как точное совпадение.'],
    ['Сценарий важнее вкуса', 'Подбор смотрит на практическое использование: кто ездит, сколько багажа, насколько важны дальние поездки.'],
    ['Пробег меняет расходы', 'Город, трасса и годовой километраж влияют на примерную стоимость владения и уместность типа двигателя.'],
    ['Приоритеты не отсекают', 'Комфорт, экономичность, практичность и динамика меняют порядок вариантов и объяснения.'],
    ['Это жёсткие требования', 'Если указать полный привод, автомат или минимальный год, неподходящие автомобили уйдут в ближайшие варианты.'],
  ][step]

  return (
    <>
      <p className="mb-3 text-[10px] font-bold uppercase tracking-[0.2em] text-stone">{content[0]}</p>
      <p className="text-sm leading-relaxed text-stone">{content[1]}</p>
    </>
  )
}

function OptionButton({ active, onClick, title, description }: { active: boolean; onClick: () => void; title: string; description?: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`border p-5 text-left transition-colors focus:outline-none focus:ring-2 focus:ring-navy/30 ${active ? 'border-navy bg-navy text-sand' : 'border-slate bg-snow text-ink hover:border-ink'}`}
    >
      <span className="block text-base font-extrabold">{title}</span>
      {description && <span className={`mt-2 block text-sm leading-relaxed ${active ? 'text-sand/75' : 'text-stone'}`}>{description}</span>}
    </button>
  )
}

function PillButton({ active, disabled, onClick, children }: { active: boolean; disabled?: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={`border px-4 py-3 text-sm font-semibold transition-colors focus:outline-none focus:ring-2 focus:ring-navy/30 ${active ? 'border-navy bg-navy text-sand' : disabled ? 'cursor-not-allowed border-slate text-stone/35' : 'border-slate bg-snow text-ink hover:border-ink'}`}
    >
      {children}
    </button>
  )
}

function RequirementGroup({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="mb-6">
      <p className="mb-3 text-xs font-bold uppercase tracking-wide text-stone">{title}</p>
      <div className="flex flex-wrap gap-3">{children}</div>
    </div>
  )
}

function ReasonBlock({ title, items }: { title: string; items: string[] }) {
  return (
    <div>
      <p className="mb-2 text-[10px] font-bold uppercase tracking-wide text-stone">{title}</p>
      <ul className="space-y-2">
        {items.map((item) => (
          <li key={item} className="text-sm leading-relaxed text-stone">{item}</li>
        ))}
      </ul>
    </div>
  )
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="mb-1 text-[10px] font-bold uppercase tracking-wide text-stone">{label}</p>
      <p className="font-semibold text-ink">{value}</p>
    </div>
  )
}

function SummaryPill({ children, tone = 'soft' }: { children: React.ReactNode; tone?: 'soft' | 'hard' }) {
  return (
    <span className={`border px-3 py-1.5 text-xs font-semibold ${tone === 'hard' ? 'border-navy/25 bg-navy/8 text-navy' : 'border-slate text-stone'}`}>
      {children}
    </span>
  )
}

function buildProfile(answers: SelectionAnswers): SelectionProfile | null {
  if (!answers.budgetMax || !answers.usage || !answers.annualMileage || !answers.environment || answers.priorities.length === 0) {
    return null
  }

  return {
    budget: {
      max: answers.budgetMax,
      target: answers.budgetTarget,
      currency: 'USD',
    },
    usage: answers.usage,
    annualMileage: answers.annualMileage,
    environment: answers.environment,
    priorities: answers.priorities,
    requirements: {
      bodyTypes: answers.bodyTypes.length ? answers.bodyTypes : undefined,
      fuelTypes: answers.fuelTypes.length ? answers.fuelTypes : undefined,
      drivetrain: answers.drivetrain,
      transmission: answers.transmission,
      minimumYear: answers.minimumYear,
      maximumMileage: answers.maximumMileage,
    },
    preferences: {
      stockOnly: true,
      openToImport: true,
    },
  }
}

function hasHardRequirements(profile: SelectionProfile) {
  return Boolean(
    profile.requirements.bodyTypes?.length ||
    profile.requirements.fuelTypes?.length ||
    profile.requirements.drivetrain ||
    profile.requirements.transmission ||
    profile.requirements.minimumYear ||
    profile.requirements.maximumMileage
  )
}

function canProceed(step: Step, answers: SelectionAnswers) {
  if (step === 0) return Boolean(answers.budgetMax)
  if (step === 1) return Boolean(answers.usage)
  if (step === 2) return Boolean(answers.annualMileage && answers.environment)
  if (step === 3) return answers.priorities.length > 0
  return true
}

function toggleArray<T extends 'priorities' | 'bodyTypes' | 'fuelTypes'>(
  answers: SelectionAnswers,
  field: T,
  value: SelectionAnswers[T][number],
  limit?: number
) {
  const current = answers[field] as Array<typeof value>
  const next = current.includes(value)
    ? current.filter((item) => item !== value)
    : limit && current.length >= limit
      ? current
      : [...current, value]
  return { ...answers, [field]: next }
}

function buildImportHref(profile: SelectionProfile) {
  const params = new URLSearchParams()
  params.set('budget', String(profile.budget.max))
  if (profile.requirements.drivetrain) params.set('drivetrain', profile.requirements.drivetrain)
  if (profile.requirements.bodyTypes?.[0]) params.set('body', profile.requirements.bodyTypes[0])
  if (profile.requirements.fuelTypes?.[0]) params.set('fuel', profile.requirements.fuelTypes[0])
  return `/import?${params.toString()}`
}
