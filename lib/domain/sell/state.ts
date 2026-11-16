import type { SellerVehicleSelectionState } from './types'

export function resetSellerVehicleAfterMakeChange(
  state: SellerVehicleSelectionState,
  nextMake: Pick<SellerVehicleSelectionState, 'makeId' | 'makeQuery'>
): SellerVehicleSelectionState {
  return {
    ...state,
    ...nextMake,
    modelId: '',
    modelQuery: '',
    year: '',
    generationId: '',
    engineVariantId: '',
    engineQuery: '',
    manualVehicleConfiguration: false,
  }
}

export function resetSellerVehicleAfterModelChange(
  state: SellerVehicleSelectionState,
  nextModel: Pick<SellerVehicleSelectionState, 'modelId' | 'modelQuery'> & { year?: string }
): SellerVehicleSelectionState {
  return {
    ...state,
    modelId: nextModel.modelId,
    modelQuery: nextModel.modelQuery,
    year: nextModel.year ?? '',
    generationId: '',
    engineVariantId: '',
    engineQuery: '',
    manualVehicleConfiguration: false,
  }
}

export function resetSellerVehicleAfterYearChange(
  state: SellerVehicleSelectionState,
  year: string
): SellerVehicleSelectionState {
  return {
    ...state,
    year,
    generationId: '',
    engineVariantId: '',
    engineQuery: '',
  }
}

export function resetSellerVehicleAfterGenerationChange(
  state: SellerVehicleSelectionState,
  generationId: string
): SellerVehicleSelectionState {
  return {
    ...state,
    generationId,
    engineVariantId: '',
    engineQuery: '',
  }
}

