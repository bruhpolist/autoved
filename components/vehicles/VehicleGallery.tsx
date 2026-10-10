"use client";

import { useState } from 'react'
import Image from 'next/image'
import { getVehicleGallery } from '@/lib/domain/vehicles/media'
import type { Vehicle } from '@/lib/domain/vehicles/types'

export default function VehicleGallery({ vehicle }: { vehicle: Vehicle }) {
  const gallery = getVehicleGallery(vehicle)
  const [activeImg, setActiveImg] = useState(0)
  const active = gallery[activeImg]

  return (
    <div>
      <div className="relative mb-3 aspect-[16/10] overflow-hidden bg-mist">
        {active ? (
          <Image
            src={active.url}
            alt={active.alt}
            fill
            sizes="(min-width: 1024px) 70vw, 100vw"
            className="object-cover transition-opacity duration-300"
            loading="eager"
            fetchPriority="high"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-xs font-semibold text-stone">
            Фото скоро
          </div>
        )}
      </div>
      {gallery.length > 1 && (
        <div className="grid grid-cols-4 gap-2">
          {gallery.map((img, i) => (
            <button
              key={img.id}
              onClick={() => setActiveImg(i)}
              className={`aspect-[16/10] overflow-hidden border-2 bg-mist transition-colors ${
                activeImg === i ? 'border-navy' : 'border-transparent hover:border-slate'
              }`}
            >
              <span className="relative block h-full w-full">
                <Image src={img.url} alt="" fill sizes="25vw" className="object-cover" />
              </span>
            </button>
          ))}
        </div>
      )}
      <p className="mt-3 text-xs text-stone">
        {gallery.length} фото · Полный фотоотчёт по запросу
      </p>
    </div>
  )
}
