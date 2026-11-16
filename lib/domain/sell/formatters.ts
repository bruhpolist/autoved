export function parseMileageKm(value: string) {
  const digits = value.replace(/\D/g, '')
  if (!digits) return undefined
  const mileage = Number(digits)
  if (!Number.isFinite(mileage) || mileage < 0) return undefined
  return Math.min(mileage, 9999999)
}

export function formatMileageKm(value?: number) {
  if (value === undefined || !Number.isFinite(value)) return undefined
  return `${Math.max(0, Math.round(value)).toLocaleString('ru-RU').replace(/\u00a0/g, ' ')} км`
}

export function formatSellerVehicleTitle(make?: string, model?: string, year?: number) {
  return [make, model, year].filter(Boolean).join(' · ')
}
