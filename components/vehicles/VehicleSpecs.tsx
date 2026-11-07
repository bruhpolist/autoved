import {
  formatDrivetrain,
  formatFuelType,
  formatTransmission,
} from '@/lib/domain/vehicles/formatters'
import type { Vehicle } from '@/lib/domain/vehicles/types'

export default function VehicleSpecs({ vehicle }: { vehicle: Vehicle }) {
  const rows = [
    { label: 'Двигатель', value: vehicle.specification.engine },
    { label: 'Топливо', value: formatFuelType(vehicle.specification.fuelType) },
    { label: 'КПП', value: formatTransmission(vehicle.specification.transmission, vehicle.specification.transmissionLabel) },
    { label: 'Привод', value: formatDrivetrain(vehicle.specification.drivetrain) },
    { label: 'Цвет', value: vehicle.specification.color ?? 'Уточняется' },
  ]

  return (
    <div className="mb-6 divide-y divide-slate border-t border-slate">
      {rows.map(({ label, value }) => (
        <div key={label} className="flex items-center justify-between py-3">
          <span className="text-xs font-semibold uppercase tracking-wide text-stone">{label}</span>
          <span className="text-sm font-semibold text-ink">{value}</span>
        </div>
      ))}
    </div>
  )
}
