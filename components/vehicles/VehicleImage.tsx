import { getPrimaryVehicleImage } from '@/lib/domain/vehicles/media'
import type { Vehicle } from '@/lib/domain/vehicles/types'
import Image from 'next/image'

interface VehicleImageProps {
  vehicle: Vehicle
  className?: string
  imageClassName?: string
  loading?: 'eager' | 'lazy'
  eager?: boolean
}

export default function VehicleImage({
  vehicle,
  className = 'aspect-[16/10] overflow-hidden bg-mist',
  imageClassName = 'h-full w-full object-cover',
  loading = 'lazy',
  eager = false,
}: VehicleImageProps) {
  const image = getPrimaryVehicleImage(vehicle)

  return (
    <div className={`relative ${className}`}>
      {image ? (
        <Image
          src={image.url}
          unoptimized={image.url.startsWith("/api/media/")}
          alt={image.alt}
          fill
          sizes="(min-width: 1280px) 33vw, (min-width: 768px) 50vw, 100vw"
          className={imageClassName}
          loading={eager ? 'eager' : loading}
          fetchPriority={eager ? 'high' : undefined}
        />
      ) : (
        <div className="flex h-full w-full items-center justify-center bg-mist text-xs font-semibold text-stone">
          Фото скоро
        </div>
      )}
    </div>
  )
}
