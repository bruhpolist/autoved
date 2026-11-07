"use client";

import Link from 'next/link'
import { useState } from 'react'
import {
  formatMileage,
  formatVehiclePrice,
  formatVehicleTitle,
} from '@/lib/domain/vehicles/formatters'
import type { Vehicle } from '@/lib/domain/vehicles/types'
import VehicleImage from './VehicleImage'

interface CarCardProps {
  vehicle: Vehicle
  compareIds?: string[]
  onToggleCompare?: (id: string) => void
  variant?: 'default' | 'preview'
  eager?: boolean
}

export default function CarCard({
  vehicle,
  compareIds = [],
  onToggleCompare,
  variant = 'default',
  eager = false,
}: CarCardProps) {
  const [hovered, setHovered] = useState(false)
  const inCompare = compareIds.includes(vehicle.id)
  const compareDisabled = compareIds.length >= 3 && !inCompare
  const href = `/cars/${vehicle.slug}`
  const trustBadge = vehicle.content.trustBadge

  if (variant === 'preview') {
    return (
      <Link
        href={href}
        className="group block"
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
      >
        <VehicleImage
          vehicle={vehicle}
          imageClassName={`h-full w-full object-cover transition-transform duration-500 ${hovered ? 'scale-105' : 'scale-100'}`}
          eager={eager}
        />
        <div className="border-b border-slate px-1 pb-5 pt-4">
          {trustBadge && (
            <div className="mb-2 flex gap-2">
              <span className="bg-navy/8 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-navy/70">
                {trustBadge}
              </span>
            </div>
          )}
          <div className="mb-1 flex items-baseline justify-between gap-2">
            <h3 className="text-base font-bold leading-snug text-ink">
              {formatVehicleTitle(vehicle)}
            </h3>
            <span className="shrink-0 text-lg font-extrabold text-navy">
              {formatVehiclePrice(vehicle)}
            </span>
          </div>
          <p className="mb-3 text-sm text-stone">
            {vehicle.identity.year} · {formatMileage(vehicle.specification.mileage)} · {vehicle.specification.engine}
            {vehicle.specification.drivetrain === 'all' ? ' · Полный привод' : ''}
          </p>
          <span className="text-xs font-semibold text-navy/70 transition-colors group-hover:text-navy">
            Подробнее →
          </span>
        </div>
      </Link>
    )
  }

  return (
    <div
      className={`group relative bg-sand transition-shadow ${inCompare ? 'outline outline-2 outline-navy/25 outline-offset-0' : ''}`}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      <Link href={href} className="block">
        <VehicleImage
          vehicle={vehicle}
          imageClassName={`h-full w-full object-cover transition-transform duration-500 ${hovered ? 'scale-105' : 'scale-100'}`}
          eager={eager}
        />
        <div className="px-4 pb-3 pt-4">
          <div className="mb-2.5 flex flex-wrap gap-1.5">
            {trustBadge && (
              <span className="bg-navy/8 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-navy/70">
                {trustBadge}
              </span>
            )}
            {vehicle.specification.drivetrain === 'all' && (
              <span className="bg-stone/8 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-stone/60">
                AWD
              </span>
            )}
          </div>
          <div className="mb-1 flex items-baseline justify-between gap-2">
            <h3 className="text-[15px] font-bold leading-snug text-ink">
              {formatVehicleTitle(vehicle)}
            </h3>
            <span className="shrink-0 whitespace-nowrap text-base font-extrabold text-navy">
              {formatVehiclePrice(vehicle)}
            </span>
          </div>
          <p className="text-xs text-stone">
            {vehicle.identity.year} · {formatMileage(vehicle.specification.mileage)} · {vehicle.specification.engine}
          </p>
        </div>
      </Link>
      <div className="flex items-center justify-between gap-2 px-4 pb-4">
        <Link href={href} className="text-xs font-semibold text-navy/60 transition-colors hover:text-navy">
          Подробнее →
        </Link>
        {onToggleCompare && (
          <button
            onClick={() => onToggleCompare(vehicle.id)}
            disabled={compareDisabled}
            className={`whitespace-nowrap border px-3 py-1.5 text-[11px] font-semibold transition-colors ${
              inCompare
                ? 'border-navy bg-navy text-sand'
                : compareDisabled
                  ? 'cursor-not-allowed border-slate text-stone/30'
                  : 'border-slate text-stone hover:border-stone hover:text-ink'
            }`}
          >
            {inCompare ? '✓ Выбрано' : 'Сравнить'}
          </button>
        )}
      </div>
    </div>
  )
}
