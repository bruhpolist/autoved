"use client";
import { useUnsavedChanges } from "@/hooks/useUnsavedChanges";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import CustomSelect from "@/components/CustomSelect";
import { MAX_VEHICLE_PHOTOS } from "@/lib/domain/vehicles/media";
import VehiclePhotos from "./VehiclePhotos";
import NumberInput from "@/components/ui/NumberInput";
import styles from "./VehicleEditor.module.css";
import type { VehicleHistoryItem } from "@/lib/domain/vehicles/types";
import {
  availabilityLabels,
  vehicleReadiness,
  type VehicleRecord,
} from "@/lib/domain/crm/vehicles";
import VehicleTaxonomyFields, { engineSpecification } from "./VehicleTaxonomyFields";
import CarCard from "@/components/vehicles/CarCard";
import VehicleDetailView from "@/components/vehicles/VehicleDetailView";
import VehicleGallery from "@/components/vehicles/VehicleGallery";
import { VehiclePreviewProvider } from "@/components/vehicles/PreviewContext";

function Field({
  name,
  path,
  value,
  onChange,
  type = "text",
  options,
  issue,
}: {
  name: string;
  path: string;
  value: unknown;
  onChange: (value: string) => void;
  type?: string;
  options?: Record<string, string>;
  issue?: string;
}) {
  return (
    <div className="crm-field">
      <label htmlFor={path}>{name}</label>
      {options ? (
        <CustomSelect variant="crm" id={path} invalid={!!issue}
          describedBy={issue ? `${path}-error` : undefined}
          value={String(value ?? "")} onChange={onChange}
          options={Object.entries(options).map(([value,label]) => ({value,label}))} />
      ) : type === "textarea" ? (
        <textarea
          id={path}
          aria-invalid={!!issue}
          aria-describedby={issue ? `${path}-error` : undefined}
          value={String(value ?? "")}
          onChange={(e) => onChange(e.target.value)}
          rows={4}
        />
      ) : type === "number" ? (
        <NumberInput id={path} value={String(value ?? "")} onValueChange={onChange} emptyZero
          placeholder={({"pricing.amount":"Например: 25 000","pricing.previousAmount":"Например: 27 000","specification.mileage":"Например: 120 000","specification.engineCC":"Например: 2 000","specification.power":"Например: 190","identity.owners":"Например: 1"} as Record<string,string>)[path] ?? "Введите значение"}
          aria-invalid={!!issue} aria-describedby={issue ? `${path}-error` : undefined}/>
      ) : (
        <input
          id={path}
          aria-invalid={!!issue}
          aria-describedby={issue ? `${path}-error` : undefined}
          type={type}
          value={String(value ?? "")}
          onChange={(e) => onChange(e.target.value)}
          min={type === "number" ? 0 : undefined}
        />
      )}
      {issue && (
        <small id={`${path}-error`} className="crm-field-error">
          {issue}
        </small>
      )}
    </div>
  );
}
export default function VehicleEditor({ initial }: { initial: VehicleRecord }) {
  const [record, setRecord] = useState(initial);
  const [vehicle, setVehicle] = useState(initial.draft);
  const [pending, setPending] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadPreviews, setUploadPreviews] = useState<{ url: string; name: string }[]>([]);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const photoDialog = useRef<HTMLDialogElement>(null);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [preview, setPreview] = useState<"card" | "full" | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const router = useRouter();
  const dirty = JSON.stringify(vehicle) !== JSON.stringify(record.draft);
  const issues = vehicleReadiness(vehicle);
  const errors = issues.filter((i) => i.severity === "error");
  useUnsavedChanges(dirty);
  useEffect(() => {
    if (preview && !dialog.current?.open) dialog.current?.showModal();
    else if (!preview) dialog.current?.close();
  }, [preview]);
  useEffect(() => {
    if (photoPreview && !photoDialog.current?.open) photoDialog.current?.showModal();
    else if (!photoPreview) photoDialog.current?.close();
  }, [photoPreview]);
  const set = (path: string, value: unknown) =>
    setVehicle((prev) => {
      const next = structuredClone(prev);
      const parts = path.split(".");
      let target: Record<string, unknown> = next as unknown as Record<
        string,
        unknown
      >;
      for (const part of parts.slice(0, -1))
        target = target[part] as Record<string, unknown>;
      target[parts.at(-1)!] = value;
      return next;
    });
  const field = (
    name: string,
    path: string,
    type = "text",
    options?: Record<string, string>,
  ) => {
    let value: unknown = vehicle;
    for (const part of path.split("."))
      value = (value as Record<string, unknown> | undefined)?.[part];
    return (
      <Field
        key={path}
        name={name}
        path={path}
        value={value}
        type={type}
        options={options}
        issue={
          issues.find((i) => i.path === path && i.severity === "error")?.label
        }
        onChange={(v) =>
          set(
            path,
            type === "number"
              ? v === ""
                ? [
                    "pricing.amount",
                    "specification.mileage",
                    "specification.engineCC",
                    "identity.year",
                  ].includes(path)
                  ? 0
                  : null
                : Number(v)
              : v,
          )
        }
      />
    );
  };
  async function save(action: string) {
    if (
      (action === "hide" || action === "publish") &&
      !window.confirm(
        action === "hide"
          ? "Скрыть автомобиль со всех публичных страниц?"
          : "Опубликовать текущие изменения на сайте?",
      )
    )
      return;
    setPending(true);
    setError("");
    setMessage("");
    try {
      const r = await fetch(
        `/api/crm/vehicles${record.version ? `/${record.id}` : ""}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ vehicle, version: record.version, action }),
        },
      );
      const data = await r.json().catch(() => ({
        error: "Сервис временно недоступен. Повторите попытку.",
      }));
      if (!r.ok) throw new Error(data.error);
      setRecord(data);
      if (action === "save" || action === "publish") setVehicle(data.draft);
      setMessage(
        action === "publish"
          ? "Объявление опубликовано"
          : action === "hide"
            ? "Автомобиль скрыт с сайта"
            : action === "show"
              ? "Автомобиль снова виден на сайте"
              : "Черновик сохранён",
      );
      if (!record.version) router.replace(`/crm/listings/${data.id}`);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Не удалось сохранить");
    } finally {
      setPending(false);
    }
  }
  async function upload(files: FileList | null) {
    if (!files || !files.length || uploading) return;
    if (vehicle.media.length + files.length > MAX_VEHICLE_PHOTOS) {
      setError(`Можно загрузить до ${MAX_VEHICLE_PHOTOS} фотографий. Сейчас добавлено: ${vehicle.media.length}.`);
      return;
    }
    const selectedFiles = Array.from(files);
    const previews = selectedFiles.map(file => ({url: URL.createObjectURL(file), name: file.name}));
    setUploadPreviews(previews);
    setUploading(true);
    setError("");
    try {
      for (const [index, file] of selectedFiles.entries()) {
        const r = await fetch("/api/crm/media", {
          method: "POST",
          headers: { "Content-Type": file.type },
          body: file,
        });
        const data = await r.json().catch(() => ({
          error: "Сервис временно недоступен. Повторите попытку.",
        }));
        if (!r.ok) throw new Error(data.error);
        setVehicle((prev) => ({
          ...prev,
          media: [
            ...prev.media,
            {
              id: data.id,
              url: data.url,
              type: "image",
              alt:
                `${prev.identity.make} ${prev.identity.model}`.trim() ||
                `Фото автомобиля ${prev.media.length+1}`,
              isPrimary: !prev.media.length,
              sortOrder: prev.media.length,
            },
          ],
        }));
        setUploadPreviews(previews.slice(index + 1));
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Не удалось загрузить фото",
      );
    } finally {
      previews.forEach(preview => URL.revokeObjectURL(preview.url));
      setUploadPreviews([]);
      setUploading(false);
    }
  }
  return (
    <>
      <div className="crm-heading">
        <div>
          <Link href="/crm/listings">Все объявления</Link>
          <h1>
            {record.version ? "Редактирование автомобиля" : "Новый автомобиль"}
          </h1>
          <p>
            {dirty
              ? "Есть несохранённые изменения"
              : record.visible
                ? "Опубликован на сайте"
                : record.published
                  ? "Скрыт с сайта"
                  : "Черновик"}
          </p>
        </div>
        <button
          className="crm-primary"
          disabled={pending || uploading}
          onClick={() => save("save")}
        >
          {pending ? "Сохраняем…" : "Сохранить черновик"}
        </button>
      </div>
      {error && (
        <div className="crm-error" role="alert" tabIndex={-1}>
          {error}
        </div>
      )}
      {message && (
        <p className="crm-success" role="status">
          {message}
        </p>
      )}
      <nav className="crm-section-nav" aria-label="Разделы автомобиля">
        <a href="#identity">Автомобиль и цена</a><a href="#specification">Характеристики</a><a href="#availability">Наличие</a><a href="#media">Фотографии ({vehicle.media.length})</a><a href="#description">Описание</a><a href="#inspection">Осмотр и история</a>
      </nav>
      {record.id.startsWith("demo-crm-") && <p className="crm-demo-note">Демонстрационная карточка. Это тестовые данные для проверки CRM.</p>}
      <div className={styles.layout}>
        <div className={styles.sections}>
          <section className="crm-panel" id="identity">
            <h2>Автомобиль и цена</h2>
            <VehicleTaxonomyFields value={vehicle.identity}
              onChange={identity => setVehicle(prev => ({...prev, identity: {...prev.identity, ...identity}, specification: {...prev.specification, engine:"",engineCC:0,power:undefined,drivetrain:undefined,transmission:undefined,transmissionLabel:undefined}}))}
              onEngine={engine => setVehicle(prev => ({...prev, specification: {...prev.specification, ...engineSpecification(engine)}}))}
            />
            <div className="crm-fields">
              {field("Slug в адресе страницы", "slug")}
              {field("Комплектация", "identity.trim")}
              {field("Цена, USD", "pricing.amount", "number")}
              {field(
                "Предыдущая цена, USD",
                "pricing.previousAmount",
                "number",
              )}
              {field("VIN (для сотрудников)", "identity.vin")}
            </div>
          </section>
          <section className="crm-panel" id="specification">
            <h2>Характеристики</h2>
            <div className="crm-fields">
              {field("Пробег, км", "specification.mileage", "number")}
              {field("Двигатель: обозначение", "specification.engine")}
              {field("Объём, см³", "specification.engineCC", "number")}
              {field("Мощность, л.с.", "specification.power", "number")}
              {field("Топливо", "specification.fuelType", "text", {
                gasoline: "Бензин",
                diesel: "Дизель",
                hybrid: "Гибрид",
              })}
              {field("КПП", "specification.transmission", "text", {
                "": "Уточняется",
                automatic: "Автомат",
                manual: "Механика",
                robot: "Робот",
                cvt: "Вариатор",
              })}
              {field("Обозначение КПП", "specification.transmissionLabel")}
              {field("Привод", "specification.drivetrain", "text", {
                "": "Уточняется",
                front: "Передний",
                rear: "Задний",
                all: "Полный",
              })}
              {field("Кузов", "specification.bodyType", "text", {
                "": "Уточняется",
                crossover: "Кроссовер",
                sedan: "Седан",
                wagon: "Универсал",
                hatchback: "Хэтчбек",
              })}
              {field("Обозначение кузова", "specification.bodyTypeLabel")}
              {field("Цвет", "specification.color")}
              {field("Количество владельцев", "specification.owners", "number")}
            </div>
          </section>
          <section className="crm-panel" id="availability">
            <h2>Наличие и происхождение</h2>
            <div className="crm-fields">
              {field(
                "Коммерческий статус",
                "availability.status",
                "text",
                availabilityLabels,
              )}
              {field("Место осмотра", "availability.location")}
              {field("Рынок", "source.market", "text", {
                unknown: "Не указан",
                belarus: "Беларусь",
                eu: "Европа",
                russia: "Россия",
                korea: "Корея",
              })}
              {field("Страна", "source.country")}
              {field("Аукцион / источник", "source.auction")}
              {field("Дата приобретения", "source.acquiredAt", "date")}
              {field("Дата ввоза", "source.importedAt", "date")}
            </div>
            <p className="crm-note">
              Статус «Продан» сохраняет опубликованную страницу. Чтобы убрать
              её, используйте «Скрыть с сайта».
            </p>
          </section>
          <section className="crm-panel" id="media">
            <VehiclePhotos media={vehicle.media} uploading={uploading} pending={uploadPreviews}
              onUpload={upload} onChange={media=>set("media",media)} onPreview={setPhotoPreview}/>
          </section>
          <section className="crm-panel" id="description">
            <h2>Описание и особенности</h2>
            {field("Описание", "content.summary", "textarea")}
            <label>
              Особенности, каждая с новой строки
              <textarea
                value={vehicle.content.highlights?.join("\n") ?? ""}
                onChange={(e) =>
                  set("content.highlights", e.target.value.split("\n"))
                }
              />
            </label>
            <label>
              Что учитывать, каждое с новой строки
              <textarea
                value={vehicle.content.considerations?.join("\n") ?? ""}
                onChange={(e) =>
                  set("content.considerations", e.target.value.split("\n"))
                }
              />
            </label>
            {field("Рекомендации по модели", "content.modelGuide", "textarea")}
            {field("Метка доверия", "content.trustBadge")}
            <p className="crm-note">
              Указывайте только подтверждённые проверки и особенности.
            </p>
          </section>
          <section className="crm-panel" id="inspection">
            <h2>Осмотр и история</h2>
            <div className="crm-fields">
              {field("Статус осмотра", "inspection.status", "text", {
                none: "Нет данных",
                pending: "Ожидает проверки",
                verified: "Проверен",
                checked: "Проверено",
                attention: "Требует внимания",
                issue: "Есть замечания",
                notChecked: "Не проверено",
              })}
              {field("Дата осмотра", "inspection.inspectedAt", "date")}
            </div>
            {field("Результат осмотра", "inspection.summary", "textarea")}
            {(vehicle.inspection?.categories ?? []).map((c, i) => (
              <div className="crm-repeat" key={i}>
                <label>
                  Категория
                  <input
                    value={c.name}
                    onChange={(e) =>
                      set(
                        "inspection.categories",
                        vehicle.inspection!.categories!.map((x, j) =>
                          j === i ? { ...x, name: e.target.value } : x,
                        ),
                      )
                    }
                  />
                </label>
                <div className="crm-field">
                  <CustomSelect variant="crm" label="Результат" value={c.status}
                    onChange={(value) =>
                      set(
                        "inspection.categories",
                        vehicle.inspection!.categories!.map((x, j) =>
                          j === i ? { ...x, status: value } : x,
                        ),
                      )
                    }
                    options={Object.entries({
                      checked: "Проверено",
                      attention: "Требует внимания",
                      issue: "Замечания",
                      notChecked: "Не проверено",
                      verified: "Проверен",
                      pending: "В ожидании",
                      none: "Нет данных",
                    }).map(([value,label]) => ({value,label}))} />
                </div>
                <label>
                  Примечание
                  <textarea
                    value={c.notes ?? ""}
                    onChange={(e) =>
                      set(
                        "inspection.categories",
                        vehicle.inspection!.categories!.map((x, j) =>
                          j === i ? { ...x, notes: e.target.value } : x,
                        ),
                      )
                    }
                  />
                </label>
                <button
                  onClick={() =>
                    set(
                      "inspection.categories",
                      vehicle.inspection!.categories!.filter((_, j) => j !== i),
                    )
                  }
                >
                  Удалить категорию
                </button>
              </div>
            ))}
            {(vehicle.history ?? []).map((h, i) => (
              <div className="crm-repeat" key={h.id}>
                {(["title", "date", "description", "evidence"] as const).map(
                  (k) => (
                    <label key={k}>
                      {
                        {
                          title: "Событие",
                          date: "Дата",
                          description: "Описание",
                          evidence: "Подтверждение",
                        }[k]
                      }
                      <input
                        value={h[k] ?? ""}
                        type={k === "date" ? "date" : "text"}
                        onChange={(e) =>
                          set(
                            "history",
                            vehicle.history!.map((x, j) =>
                              j === i ? { ...x, [k]: e.target.value } : x,
                            ),
                          )
                        }
                      />
                    </label>
                  ),
                )}
                <div className="crm-field">
                  <CustomSelect variant="crm" label="Тип" value={h.type}
                    onChange={(value) =>
                      set(
                        "history",
                        vehicle.history!.map((x, j) =>
                          j === i ? { ...x, type: value } : x,
                        ),
                      )
                    }
                    options={Object.entries({
                      service: "Обслуживание",
                      inspection: "Осмотр",
                      ownership: "Владение",
                      import: "Ввоз",
                      note: "Заметка",
                    }).map(([value,label]) => ({value,label}))} />
                </div>
                <button
                  onClick={() =>
                    set(
                      "history",
                      vehicle.history!.filter((_, j) => j !== i),
                    )
                  }
                >
                  Удалить событие
                </button>
              </div>
            ))}
            <div className={styles.sectionActions}>
            <button
              onClick={() =>
                set("inspection.categories", [
                  ...(vehicle.inspection?.categories ?? []),
                  { name: "", status: "notChecked" },
                ])
              }
            >
              Добавить категорию осмотра
            </button>
            <button
              onClick={() =>
                set("history", [
                  ...(vehicle.history ?? []),
                  {
                    id: crypto.randomUUID(),
                    type: "note",
                    title: "",
                  } satisfies VehicleHistoryItem,
                ])
              }
            >
              Добавить событие
            </button>
            </div>
          </section>
        </div>
        <aside className={styles.rail}>
          <section className="crm-panel">
            <h2>Готовность к публикации</h2>
            <progress
              aria-label="Готовность объявления"
              max={7}
              value={7 - new Set(errors.map((e) => e.path)).size}
            />
            <p>
              {errors.length
                ? `${errors.length} полей требуют заполнения`
                : "Обязательные поля заполнены"}
            </p>
            <ul className="crm-issues">
              {issues.map((issue) => (
                <li key={issue.path}>
                  <a
                    href={`#${issue.path}`}
                    onClick={() => document.getElementById(issue.path)?.focus()}
                  >
                    {issue.label}
                  </a>
                  <span>
                    {issue.severity === "warning"
                      ? "Рекомендация"
                      : "Обязательно"}
                  </span>
                </li>
              ))}
            </ul>
            <div className="crm-stack">
              <button onClick={() => setPreview("card")}>
                Предпросмотр карточки
              </button>
              <button onClick={() => setPreview("full")}>
                Предпросмотр страницы
              </button>
              <button
                disabled={pending || uploading || errors.length > 0}
                onClick={() => save("publish")}
              >
                Опубликовать изменения
              </button>
              {record.published && (
                <button
                  disabled={pending}
                  onClick={() => save(record.visible ? "hide" : "show")}
                >
                  {record.visible ? "Скрыть с сайта" : "Вернуть на сайт"}
                </button>
              )}
              {record.visible && (
                <a href={`/cars/${record.slug}`} target="_blank">
                  Открыть опубликованную страницу
                </a>
              )}
            </div>
          </section>
        </aside>
      </div>
      <dialog ref={photoDialog} aria-label="Просмотр фотографий" className="crm-preview crm-photo-lightbox"
        onCancel={() => setPhotoPreview(null)} onClose={() => setPhotoPreview(null)}>
        <div className="crm-preview-bar"><strong>Фотографии автомобиля</strong>
          <button type="button" autoFocus onClick={() => setPhotoPreview(null)}>Закрыть фотографии</button>
        </div>
        <div className="crm-preview-content">
          {photoPreview && <VehicleGallery key={photoPreview} vehicle={vehicle} initialPhotoId={photoPreview} />}
        </div>
      </dialog>
      <dialog
        ref={dialog}
        aria-label="Предпросмотр объявления"
        onCancel={() => setPreview(null)}
        onClose={() => setPreview(null)}
        className="crm-preview"
      >
        <div className="crm-preview-bar">
          <strong>Предпросмотр несохранённых изменений</strong>
          <div className="crm-actions">
            <button
              aria-pressed={preview === "card"}
              onClick={() => setPreview("card")}
            >
              Карточка
            </button>
            <button
              aria-pressed={preview === "full"}
              onClick={() => setPreview("full")}
            >
              Страница
            </button>
            <button autoFocus onClick={() => setPreview(null)}>
              Закрыть
            </button>
          </div>
        </div>
        <div className="crm-preview-content">
          {preview && (
            <VehiclePreviewProvider>
              {preview === "card" ? (
                <div className="crm-card-preview">
                  <CarCard vehicle={vehicle} />
                </div>
              ) : (
                <VehicleDetailView vehicle={vehicle} />
              )}
            </VehiclePreviewProvider>
          )}
        </div>
      </dialog>
    </>
  );
}
