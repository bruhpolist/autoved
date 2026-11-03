export interface VehicleMake {
  id: string
  group?: string
  name: string
  modelCount?: number
}

export interface VehicleModel {
  id: string
  makeId: string
  name: string
  yearStart?: number
  yearEnd?: number
  generations: VehicleGeneration[]
}

export interface VehicleGeneration {
  id: string
  modelId: string
  name: string
  yearStart?: number
  yearEnd?: number
  bodyType?: string
  engines: VehicleEngineVariant[]
}

export interface VehicleEngineVariant {
  id: string
  generationId: string
  label: string
  fuelType?: string
  cylinders?: number
  displacementCc?: number
  powerHp?: number
  torqueNm?: number
  transmission?: string
  drivetrain?: string
}

export interface VehicleMakeDetail {
  source: VehicleTaxonomySnapshot['source']
  make: VehicleMake & {
    models: VehicleModel[]
  }
}

export interface VehicleTaxonomySnapshot {
  source?: {
    name: string
    url: string
    datasetUrl?: string
    license: string
    generatedAt: string
  }
  stats?: {
    makes: number
    models: number
    generations: number
    engineVariants: number
  }
  makes: VehicleMake[]
}

export interface VehicleYearOptions {
  min?: number
  max?: number
  order?: 'asc' | 'desc'
}

export interface SearchOptions {
  limit?: number
  year?: number
  yearFrom?: number
}
