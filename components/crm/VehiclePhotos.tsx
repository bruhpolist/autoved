"use client";

import { useRef } from "react";
import Image from "next/image";
import type { VehicleMedia } from "@/lib/domain/vehicles/types";
import { MAX_VEHICLE_PHOTOS } from "@/lib/domain/vehicles/media";
import styles from "./VehiclePhotos.module.css";

export default function VehiclePhotos({media,uploading,pending,onUpload,onChange,onPreview}: {
  media:VehicleMedia[]; uploading:boolean; pending:{url:string;name:string}[];
  onUpload:(files:FileList|null)=>void; onChange:(media:VehicleMedia[])=>void; onPreview:(id:string)=>void;
}) {
  const input = useRef<HTMLInputElement>(null);
  const full = media.length>=MAX_VEHICLE_PHOTOS;
  const imageStyle = {width:"100%",height:"auto",aspectRatio:"16 / 10",objectFit:"cover" as const};
  return <div className={styles.root}>
    <div className={styles.header}>
      <div><div className={styles.heading}><h2>Фотографии</h2><span className={`crm-photo-count ${styles.count}`}>{media.length} / {MAX_VEHICLE_PHOTOS}</span></div>
        <p className={styles.hint}>До 15 фотографий, JPG, PNG или WebP до 8 МБ каждая. Выберите главное фото и порядок снимков.</p></div>
      <button type="button" className={styles.upload} disabled={uploading||full} onClick={()=>input.current?.click()}>
        {uploading ? "Загружаем фотографии…" : full ? "Добавлено 15 фотографий" : media.length ? "Добавить фотографии" : "Выбрать фотографии"}
      </button>
      <input hidden ref={input} aria-label="Загрузить фотографии" type="file" accept="image/jpeg,image/png,image/webp" multiple
        disabled={uploading||full} onChange={event=>{onUpload(event.target.files);event.target.value="";}} />
    </div>
    {!media.length&&!pending.length && <div className={styles.empty}><p>Добавьте несколько фотографий сразу или загружайте их по одной.</p></div>}
    <div className={`crm-photo-grid ${styles.grid}`}>
      {media.map((photo,index)=><div className={`crm-photo ${styles.card}`} key={photo.id}>
        <button type="button" className={`crm-photo-preview ${styles.preview}`} aria-label={`Посмотреть фото ${index+1}`} onClick={()=>onPreview(photo.id)}>
          <Image unoptimized loading="eager" src={photo.url} alt={photo.alt} width={640} height={400} style={imageStyle} className={styles.image}/>
          {photo.isPrimary&&<span className={styles.badge}>Главное фото</span>}
          <span className={styles.enlarge} aria-hidden="true"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M8 4H4v4m12-4h4v4M4 16v4h4m12-4v4h-4"/></svg></span>
        </button>
        <div className={styles.body}>
          <label className={styles.caption}>Описание фото
            <input value={photo.alt} placeholder="Например: вид спереди" onChange={event=>onChange(media.map((item,i)=>i===index?{...item,alt:event.target.value}:item))}/>
          </label>
          <div className={`crm-actions ${styles.actions}`}>
            <button type="button" aria-pressed={!!photo.isPrimary} disabled={photo.isPrimary}
              onClick={()=>onChange(media.map(item=>({...item,isPrimary:item.id===photo.id})))}>{photo.isPrimary?"Главное фото":"Сделать главным"}</button>
            <button type="button" disabled={!index} aria-label={`Переместить фото ${index+1} раньше`} onClick={()=>{
              const next=[...media];[next[index-1],next[index]]=[next[index],next[index-1]];
              onChange(next.map((item,i)=>({...item,sortOrder:i})));
            }}>Раньше</button>
            <button type="button" onClick={()=>{
              const next=media.filter(item=>item.id!==photo.id);
              onChange(next.map((item,i)=>({...item,sortOrder:i,isPrimary:next.some(item=>item.isPrimary)?item.isPrimary:i===0})));
            }}>Удалить</button>
          </div>
        </div>
      </div>)}
      {pending.map(photo=><div key={photo.url} className={`crm-upload-preview ${styles.card} ${styles.pending}`}>
        <Image unoptimized loading="eager" src={photo.url} alt={photo.name} width={640} height={400} style={imageStyle} className={styles.image}/>
        <span>Загружаем {photo.name}…</span>
      </div>)}
    </div>
  </div>;
}
