import vehicleTaxonomySnapshot from '../../../data/vehicle-taxonomy.json'
import { normalizeVehicleSearchText, rankVehicleText } from './normalize'
import type {
  SearchOptions,
  VehicleEngineVariant,
  VehicleGeneration,
  VehicleMake,
  VehicleMakeDetail,
  VehicleModel,
  VehicleYearOptions,
} from './types'

export const MIN_VEHICLE_YEAR = 1990
export const MAX_VEHICLE_YEAR = 2026
const DEFAULT_SEARCH_LIMIT = 10

export function generateVehicleYears({
  min = MIN_VEHICLE_YEAR,
  max = MAX_VEHICLE_YEAR,
  order = 'desc',
}: VehicleYearOptions = {}) {
  const years = Array.from({ length: max - min + 1 }, (_, index) => min + index)
  return order === 'desc' ? years.reverse() : years
}

export function getVehicleTaxonomySource() {
  return vehicleTaxonomySnapshot.source
}

export function getVehicleTaxonomyStats() {
  return vehicleTaxonomySnapshot.stats ?? { makes: 0, models: 0, generations: 0, engineVariants: 0 }
}

export function getVehicleMakes() {
  return vehicleTaxonomySnapshot.makes.map((make) => ({ ...make })).sort(byName)
}

export function getVehicleMake(makeId?: string) {
  return getVehicleMakes().find((make) => make.id === makeId)
}

export function searchVehicleMakes(query: string, { limit = DEFAULT_SEARCH_LIMIT }: SearchOptions = {}) {
  return rankItems(getVehicleMakes(), query).slice(0, limit)
}

export function getVehicleModels(makeDetail?: VehicleMakeDetail) {
  return makeDetail?.make.models.map((model) => ({ ...model })).sort(byName) ?? []
}

export function getVehicleModel(makeDetail: VehicleMakeDetail | undefined, modelId?: string) {
  if (!makeDetail || !modelId) return undefined
  return getVehicleModels(makeDetail).find((model) => model.id === modelId)
}

export function searchVehicleModels(makeDetail: VehicleMakeDetail | undefined, query: string, { limit = DEFAULT_SEARCH_LIMIT }: SearchOptions = {}) {
  return rankItems(getVehicleModels(makeDetail), query).slice(0, limit)
}

export function getVehicleYears(makeDetail: VehicleMakeDetail | undefined, modelId?: string) {
  const model = getVehicleModel(makeDetail, modelId)
  if (!model) return []
  const min = Math.max(MIN_VEHICLE_YEAR, model.yearStart ?? MIN_VEHICLE_YEAR)
  const max = Math.min(MAX_VEHICLE_YEAR, model.yearEnd ?? MAX_VEHICLE_YEAR)
  if (min > max) return []
  return generateVehicleYears({ min, max })
}

export function getVehicleGenerations(makeDetail: VehicleMakeDetail | undefined, modelId?: string, year?: number) {
  const model = getVehicleModel(makeDetail, modelId)
  if (!model) return []
  const generations = model.generations ?? []
  if (!year) return generations
  return generations.filter((generation) => generationMatchesYear(generation, year))
}

export function resolveVehicleGeneration(makeDetail: VehicleMakeDetail | undefined, modelId?: string, year?: number) {
  const generations = getVehicleGenerations(makeDetail, modelId, year)
  return generations.length === 1 ? generations[0] : undefined
}

export function getVehicleEngineVariants(
  makeDetail: VehicleMakeDetail | undefined,
  modelId?: string,
  year?: number,
  generationId?: string
) {
  const generations = generationId
    ? getVehicleGenerations(makeDetail, modelId).filter((generation) => generation.id === generationId)
    : getVehicleGenerations(makeDetail, modelId, year)
  return generations.flatMap((generation) => generation.engines).sort(sortEngines)
}

export function searchVehicleEngineVariants(variants: VehicleEngineVariant[], query: string, { limit = DEFAULT_SEARCH_LIMIT }: SearchOptions = {}) {
  return rankItems(variants, query, formatEngineVariant).slice(0, limit)
}

export function findVehicleEngineVariant(variants: VehicleEngineVariant[], engineVariantId?: string) {
  if (!engineVariantId) return undefined
  return variants.find((variant) => variant.id === engineVariantId)
}

export function generationMatchesYear(generation: VehicleGeneration, year: number) {
  const starts = !generation.yearStart || generation.yearStart <= year
  const ends = !generation.yearEnd || year <= generation.yearEnd
  return starts && ends
}

export function formatGenerationLabel(generation: VehicleGeneration) {
  const years = formatYearRange(generation.yearStart, generation.yearEnd)
  return [generation.name, years].filter(Boolean).join(' · ')
}

export function formatEngineVariant(variant: VehicleEngineVariant) {
  const parts = [
    formatDisplacement(variant.displacementCc),
    formatFuel(variant.fuelType),
    variant.powerHp ? `${variant.powerHp} л.с.` : undefined,
    formatDrivetrainLabel(variant.drivetrain),
    formatTransmission(variant.transmission),
  ].filter(Boolean)
  return parts.length ? parts.join(' · ') : variant.label
}

export function mapEngineFuelToConsumerType(fuelType?: string) {
  const value = normalizeVehicleSearchText(fuelType ?? '')
  if (!value) return 'any' as const
  if (value.includes('electric')) return 'electric' as const
  if (value.includes('hybrid')) return 'hybrid' as const
  if (value.includes('diesel')) return 'diesel' as const
  if (value.includes('gasoline') || value.includes('petrol')) return 'gasoline' as const
  return 'any' as const
}

export function mapEngineDrivetrain(drivetrain?: string) {
  const value = normalizeVehicleSearchText(drivetrain ?? '')
  if (!value) return ''
  if (value.includes('all') || value.includes('awd') || value.includes('4wd')) return 'all'
  if (value.includes('rear') || value.includes('rwd')) return 'rear'
  if (value.includes('front') || value.includes('fwd')) return 'front'
  return ''
}

export function parseLegacyMakeModel(value: string) {
  const normalizedValue = normalizeVehicleSearchText(value)
  if (!normalizedValue) return { make: undefined, modelQuery: undefined }
  const make = getVehicleMakes()
    .filter((item) => normalizedValue === normalizeVehicleSearchText(item.name) || normalizedValue.startsWith(`${normalizeVehicleSearchText(item.name)} `))
    .sort((a, b) => b.name.length - a.name.length)[0]
  if (!make) return { make: undefined, modelQuery: undefined }
  return { make, modelQuery: value.slice(make.name.length).trim() || undefined }
}

function rankItems<T extends VehicleMake | VehicleModel | VehicleEngineVariant>(items: T[], query: string, getLabel?: (item: T) => string) {
  const normalizedQuery = normalizeVehicleSearchText(query)
  const labelFor = getLabel ?? ((item: T) => 'label' in item ? item.label : item.name)
  return items
    .map((item) => ({ item, rank: rankVehicleText(labelFor(item), normalizedQuery) }))
    .filter(({ rank }) => Number.isFinite(rank))
    .sort((a, b) => a.rank - b.rank || labelFor(a.item).localeCompare(labelFor(b.item), 'ru'))
    .map(({ item }) => item)
}

function byName(a: VehicleMake | VehicleModel, b: VehicleMake | VehicleModel) {
  return a.name.localeCompare(b.name, 'ru')
}

function sortEngines(a: VehicleEngineVariant, b: VehicleEngineVariant) {
  return (a.fuelType ?? '').localeCompare(b.fuelType ?? '', 'ru') ||
    (a.displacementCc ?? 0) - (b.displacementCc ?? 0) ||
    (a.powerHp ?? 0) - (b.powerHp ?? 0) ||
    (a.drivetrain ?? '').localeCompare(b.drivetrain ?? '', 'ru') ||
    formatEngineVariant(a).localeCompare(formatEngineVariant(b), 'ru')
}

function formatYearRange(start?: number, end?: number) {
  if (start && end) return `${start}–${end}`
  if (start) return `${start}–н.в.`
  if (end) return `до ${end}`
  return undefined
}

function formatDisplacement(displacementCc?: number) {
  if (!displacementCc) return undefined
  return `${(displacementCc / 1000).toFixed(1).replace('.', ',')} л`
}

function formatFuel(fuelType?: string) {
  const value = normalizeVehicleSearchText(fuelType ?? '')
  if (!value) return undefined
  if (value.includes('mild hybrid diesel')) return 'MHEV дизель'
  if (value.includes('hybrid diesel')) return 'Гибрид дизель'
  if (value.includes('hybrid gasoline')) return 'Гибрид бензин'
  if (value.includes('mild hybrid')) return 'MHEV'
  if (value.includes('diesel')) return 'Дизель'
  if (value.includes('gasoline')) return 'Бензин'
  if (value.includes('electric')) return 'Электро'
  return fuelType
}

function formatDrivetrainLabel(drivetrain?: string) {
  const value = mapEngineDrivetrain(drivetrain)
  if (value === 'all') return 'Полный'
  if (value === 'front') return 'Передний'
  if (value === 'rear') return 'Задний'
  return undefined
}

function formatTransmission(transmission?: string) {
  const value = normalizeVehicleSearchText(transmission ?? '')
  if (!value) return undefined
  if (value.includes('automatic') || value.includes('steptronic') || value.includes('dct')) return 'Автомат'
  if (value.includes('manual')) return 'Механика'
  if (value.includes('cvt')) return 'CVT'
  return undefined
}
