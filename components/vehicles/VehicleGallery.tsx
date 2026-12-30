"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { getVehicleGallery, getPrimaryVehicleImage } from "@/lib/domain/vehicles/media";
import type { Vehicle } from "@/lib/domain/vehicles/types";

export default function VehicleGallery({ vehicle, compact = false, href, eager = false, initialPhotoId }: {
  vehicle: Vehicle; compact?: boolean; href?: string; eager?: boolean; initialPhotoId?: string;
}) {
  const gallery = getVehicleGallery(vehicle);
  const primary = getPrimaryVehicleImage(vehicle);
  const [selectedId, setSelectedId] = useState<string | undefined>(initialPhotoId);
  const touch = useRef<{ x: number; y: number } | null>(null);
  const activeIndex = Math.max(0, gallery.findIndex(image => image.id === (selectedId ?? primary?.id)));
  const active = gallery[activeIndex];
  function move(step: number) {
    if (gallery.length) setSelectedId(gallery[(activeIndex + step + gallery.length) % gallery.length].id);
  }
  const image = active ? <Image key={active.id} src={active.url} unoptimized={active.url.startsWith("/api/media/")}
    alt={active.alt} fill sizes={compact ? "(min-width: 1280px) 33vw, (min-width: 768px) 50vw, 100vw" : "(min-width: 1024px) 70vw, 100vw"}
    className="object-cover outline outline-1 -outline-offset-1 outline-black/10"
    loading={!compact || eager ? "eager" : "lazy"} fetchPriority={!compact || eager ? "high" : undefined} />
    : <div className="flex h-full w-full items-center justify-center text-xs font-semibold text-stone">Фото скоро</div>;

  return <div className="vehicle-gallery" onKeyDown={event => {if (event.key === "ArrowRight" || event.key === "ArrowLeft") {event.preventDefault();move(event.key === "ArrowRight" ? 1 : -1);}}} role="region" aria-label={`Фотографии ${vehicle.identity.make} ${vehicle.identity.model}`}>
    <div className="relative aspect-[16/10] overflow-hidden bg-mist" style={{ touchAction: "pan-y" }}
      onTouchStart={event => {touch.current = {x:event.touches[0].clientX,y:event.touches[0].clientY};}}
      onTouchEnd={event => {
        if (!touch.current) return;
        const dx = event.changedTouches[0].clientX-touch.current.x;
        const dy = event.changedTouches[0].clientY-touch.current.y;
        if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy)) move(dx < 0 ? 1 : -1);
        touch.current = null;
      }}>
      {href ? <Link href={href} className="absolute inset-0" aria-label={`Открыть ${vehicle.identity.make} ${vehicle.identity.model}`}>{image}</Link> : image}
      {gallery.length > 1 && <>
        <button type="button" className="vehicle-gallery-arrow vehicle-gallery-previous" aria-label="Предыдущее фото" onClick={() => move(-1)}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="m14 6-6 6 6 6" /></svg>
        </button>
        <button type="button" className="vehicle-gallery-arrow vehicle-gallery-next" aria-label="Следующее фото" onClick={() => move(1)}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="m10 6 6 6-6 6" /></svg>
        </button>
        <span className="vehicle-gallery-counter" aria-live="polite" aria-atomic="true">{activeIndex+1} / {gallery.length}</span>
      </>}
    </div>
    {!compact && gallery.length > 1 && <div className="vehicle-gallery-thumbnails" aria-label="Выбрать фотографию">
      {gallery.map((image,index) => <button key={image.id} type="button" aria-label={`Фото ${index+1}`} aria-pressed={activeIndex===index}
        onClick={() => setSelectedId(image.id)} className="vehicle-gallery-thumbnail">
        <Image src={image.url} unoptimized={image.url.startsWith("/api/media/")} alt="" fill sizes="100px" className="object-cover" />
      </button>)}
    </div>}
    {!compact && <p className="mt-3 text-xs text-stone">{gallery.length} фото · Полный фотоотчёт по запросу</p>}
  </div>;
}
