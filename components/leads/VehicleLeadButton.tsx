"use client";

import { useRef, useState } from 'react'
import {useVehiclePreview} from '@/components/vehicles/PreviewContext'
import LeadModal from './LeadModal'
import { createVehicleLeadSnapshot } from '@/lib/domain/leads/snapshots'
import type { VehicleLeadSnapshot } from '@/lib/domain/leads/types'
import type { Vehicle } from '@/lib/domain/vehicles/types'

export default function VehicleLeadButton({
  vehicle,
  children,
  className,
}: {
  vehicle: Vehicle
  children: React.ReactNode
  className: string
}) {
  const preview=useVehiclePreview()
  const [snapshot, setSnapshot] = useState<VehicleLeadSnapshot | undefined>()
  const buttonRef = useRef<HTMLButtonElement>(null)

  const close = () => {
    setSnapshot(undefined)
    buttonRef.current?.focus()
  }

  return (
    <>
      <button ref={buttonRef} type="button" disabled={preview} onClick={() => setSnapshot(createVehicleLeadSnapshot(vehicle))} className={className}>
        {children}
      </button>
      <LeadModal
        key={snapshot?.capturedAt ?? 'closed'}
        open={Boolean(snapshot)}
        snapshot={snapshot}
        heading="Ваш запрос по автомобилю"
        supportingCopy="Уточним доступность, условия просмотра и детали по выбранному автомобилю."
        onClose={close}
      />
    </>
  )
}
