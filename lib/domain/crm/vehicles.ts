import { MAX_VEHICLE_PHOTOS } from "../vehicles/media";
import type { Vehicle } from "../vehicles/types";
export interface VehicleRecord {
  id: string;
  slug: string;
  draft: Vehicle;
  published: Vehicle | null;
  visible: boolean;
  version: number;
  updatedAt: string;
  publishedAt: string | null;
}
export interface ReadinessIssue {
  path: string;
  label: string;
  severity: "error" | "warning";
}
export const availabilityLabels = {
  available: "В наличии",
  reserved: "Зарезервирован",
  sold: "Продан",
  incoming: "В пути",
};

export function emptyVehicle(id: string): Vehicle {
  return {
    id,
    slug: id,
    identity: { make: "", model: "", year: 0 },
    pricing: { amount: 0, currency: "USD" },
    specification: {
      mileage: 0,
      engine: "",
      engineCC: 0,
      fuelType: "gasoline",
    },
    source: { market: "unknown" },
    availability: { status: "available" },
    media: [],
    content: {},
    inspection: { status: "none" },
  };
}
export function vehicleReadiness(vehicle: Vehicle): ReadinessIssue[] {
  const issues: ReadinessIssue[] = [];
  const error = (path: string, label: string) =>
    issues.push({ path, label, severity: "error" });
  if (!vehicle.identity.make.trim()) error("identity.make", "Укажите марку");
  if (!vehicle.identity.model.trim()) error("identity.model", "Укажите модель");
  if (
    !Number.isInteger(vehicle.identity.year) ||
    vehicle.identity.year < 1900 ||
    vehicle.identity.year > new Date().getFullYear() + 1
  )
    error("identity.year", "Проверьте год выпуска");
  if (!Number.isFinite(vehicle.pricing.amount) || vehicle.pricing.amount <= 0)
    error("pricing.amount", "Укажите цену в USD");
  if (
    !vehicle.specification.engine.trim() ||
    vehicle.specification.engineCC <= 0
  )
    error("specification.engine", "Укажите двигатель и объём в см³");
  if (!vehicle.media.length) error("media", "Добавьте фотографию");
  if (
    vehicle.media.length &&
    vehicle.media.filter((m) => m.isPrimary).length !== 1
  )
    error("media", "Выберите одно главное фото");
  if (!vehicle.content.summary?.trim())
    error("content.summary", "Добавьте описание");
  if (!vehicle.availability.location?.trim())
    issues.push({
      path: "availability.location",
      label: "Уточните место осмотра",
      severity: "warning",
    });
  return issues;
}

const isObject = (v: unknown): v is Record<string, unknown> =>
  Boolean(v && typeof v === "object" && !Array.isArray(v));
// Merge only known paths; omitted values preserve all existing nested public data.
export function mergeVehicle(base: Vehicle, patch: unknown): Vehicle {
  if (!isObject(patch)) throw new Error("Некорректные данные автомобиля");
  const result = structuredClone(base);
  const allowed: Record<string, string[]> = {
    identity: ["make", "model", "year", "generation", "trim", "vin"],
    pricing: ["amount", "currency", "previousAmount"],
    specification: [
      "mileage",
      "engine",
      "engineCC",
      "power",
      "fuelType",
      "transmission",
      "transmissionLabel",
      "drivetrain",
      "bodyType",
      "bodyTypeLabel",
      "color",
      "owners",
    ],
    source: ["market", "country", "auction", "acquiredAt", "importedAt"],
    availability: ["status", "location", "updatedAt"],
    content: [
      "summary",
      "highlights",
      "considerations",
      "modelGuide",
      "trustBadge",
    ],
    inspection: ["status", "inspectedAt", "summary", "categories"],
  };
  const top = new Set([
    "id",
    "slug",
    "identity",
    "pricing",
    "specification",
    "source",
    "availability",
    "media",
    "inspection",
    "history",
    "content",
  ]);
  for (const key of Object.keys(patch))
    if (!top.has(key)) throw new Error(`Неизвестное поле: ${key}`);
  for (const key of [
    "identity",
    "pricing",
    "specification",
    "source",
    "availability",
    "content",
    "inspection",
  ] as const) {
    if (key in patch) {
      if (!isObject(patch[key])) throw new Error(`Некорректное поле: ${key}`);
      for (const field of Object.keys(patch[key]))
        if (!allowed[key].includes(field))
          throw new Error(`Неизвестное поле: ${key}.${field}`);
      Object.assign(result, { [key]: { ...result[key], ...patch[key] } });
      const merged = result[key] as Record<string, unknown>;
      for (const field of Object.keys(merged))
        if (merged[field] === null) {
          if (["previousAmount", "power", "owners"].includes(field))
            delete merged[field];
          else throw new Error(`Некорректное поле: ${key}.${field}`);
        }
    }
  }
  if ("slug" in patch) result.slug = patch.slug as string;
  if ("media" in patch) result.media = patch.media as Vehicle["media"];
  if ("history" in patch) result.history = patch.history as Vehicle["history"];
  validateVehicleShape(result);
  return result;
}
export function validateVehicleShape(v: Vehicle) {
  const text = (s: unknown, max = 10000) =>
    typeof s === "string" && s.length <= max;
  const number = (n: unknown, min = 0, max = 1e9) =>
    typeof n === "number" && Number.isFinite(n) && n >= min && n <= max;
  const oneOf = (s: unknown, options: string[]) =>
    typeof s === "string" && options.includes(s);
  for (const [object, keys] of [
    [v.identity, ["generation", "trim", "vin"]],
    [v.specification, ["transmissionLabel", "bodyTypeLabel", "color"]],
    [v.source, ["country", "auction", "acquiredAt", "importedAt"]],
    [v.availability, ["location", "updatedAt"]],
    [v.content, ["summary", "modelGuide", "trustBadge"]],
    [v.inspection ?? {}, ["inspectedAt", "summary"]],
  ] as Array<[object, string[]]>)
    for (const key of keys) {
      const value = (object as Record<string, unknown>)[key];
      if (value !== undefined && !text(value))
        throw new Error(`Проверьте текстовое поле ${key}`);
    }
  if (v.identity.vin && !/^[A-HJ-NPR-Z0-9]{17}$/.test(v.identity.vin))
    throw new Error(
      "VIN должен содержать 17 латинских букв и цифр без I, O, Q",
    );
  if (!text(v.slug, 150) || !/^[a-z0-9][a-z0-9-]*$/.test(v.slug))
    throw new Error("Slug: латиница, цифры и дефис");
  if (
    !text(v.identity.make, 100) ||
    !text(v.identity.model, 150) ||
    (v.identity.year !== 0 && !number(v.identity.year, 1900, new Date().getFullYear() + 1)) ||
    !Number.isInteger(v.identity.year)
  )
    throw new Error("Проверьте марку, модель и год");
  if (
    !number(v.pricing.amount) ||
    v.pricing.currency !== "USD" ||
    (v.pricing.previousAmount !== undefined &&
      !number(v.pricing.previousAmount))
  )
    throw new Error("Проверьте цену в USD");
  const s = v.specification;
  if (
    !number(s.mileage) ||
    !Number.isInteger(s.mileage) ||
    !number(s.engineCC, 0, 20000) ||
    !text(s.engine, 200) ||
    !oneOf(s.fuelType, ["gasoline", "diesel", "hybrid"])
  )
    throw new Error("Проверьте пробег и двигатель");
  if (s.power !== undefined && !number(s.power, 1, 3000))
    throw new Error("Проверьте мощность");
  if (
    s.owners !== undefined &&
    (!number(s.owners, 0, 100) || !Number.isInteger(s.owners))
  )
    throw new Error("Проверьте количество владельцев");
  if (
    s.transmission &&
    !oneOf(s.transmission, ["automatic", "manual", "robot", "cvt"])
  )
    throw new Error("Неизвестная КПП");
  if (s.drivetrain && !oneOf(s.drivetrain, ["front", "rear", "all"]))
    throw new Error("Неизвестный привод");
  if (
    s.bodyType &&
    !oneOf(s.bodyType, ["crossover", "sedan", "wagon", "hatchback"])
  )
    throw new Error("Неизвестный кузов");
  if (
    !oneOf(v.availability.status, Object.keys(availabilityLabels)) ||
    !oneOf(v.source.market, ["belarus", "eu", "russia", "korea", "unknown"])
  )
    throw new Error("Проверьте статус и рынок");
  if (
    !Array.isArray(v.media) ||
    v.media.length > MAX_VEHICLE_PHOTOS ||
    v.media.some(
      (m) =>
        !isObject(m) ||
        !text(m.id, 150) ||
        !text(m.url, 2048) ||
        !/^(https:\/\/images\.unsplash\.com\/|\/api\/media\/[a-f0-9-]{36}$)/.test(
          m.url,
        ) ||
        !text(m.alt, 300) ||
        m.type !== "image" ||
        !number(m.sortOrder, 0, 1000),
    )
  )
    throw new Error("Проверьте фотографии");
  if (v.media.filter((m) => m.isPrimary).length > 1)
    throw new Error("Главное фото должно быть одно");
  for (const a of [v.content.highlights, v.content.considerations])
    if (
      a !== undefined &&
      (!Array.isArray(a) || a.length > 50 || a.some((x) => !text(x, 1000)))
    )
      throw new Error("Проверьте списки особенностей");
  if (
    v.history !== undefined &&
    (!Array.isArray(v.history) ||
      v.history.length > 100 ||
      v.history.some(
        (h) =>
          !isObject(h) ||
          !text(h.id, 150) ||
          !text(h.title, 300) ||
          !oneOf(h.type, [
            "service",
            "inspection",
            "ownership",
            "import",
            "note",
          ]),
      ))
  )
    throw new Error("Проверьте историю автомобиля");
  for (const item of v.history ?? [])
    for (const key of ["date", "description", "evidence"] as const)
      if (item[key] !== undefined && !text(item[key]))
        throw new Error("Проверьте текст истории автомобиля");
  const statuses = [
    "verified",
    "pending",
    "none",
    "checked",
    "attention",
    "issue",
    "notChecked",
  ];
  if (
    v.inspection &&
    (!oneOf(v.inspection.status, statuses) ||
      (v.inspection.categories !== undefined &&
        (!Array.isArray(v.inspection.categories) ||
          v.inspection.categories.length > 50 ||
          v.inspection.categories.some(
            (c) =>
              !isObject(c) || !text(c.name, 200) || !oneOf(c.status, statuses),
          ))))
  )
    throw new Error("Проверьте результаты осмотра");
  if (
    v.inspection?.categories?.some(
      (c) => c.notes !== undefined && !text(c.notes),
    )
  )
    throw new Error("Проверьте примечания осмотра");
  // Bound all nested strings/objects, including optional fields, before persistence.
  const bounded = (x: unknown, depth = 0): boolean =>
    depth < 10 &&
    (x === undefined ||
      x === null ||
      typeof x === "boolean" ||
      (typeof x === "number" && Number.isFinite(x)) ||
      (typeof x === "string" && x.length <= 10000) ||
      (Array.isArray(x) &&
        x.length <= 100 &&
        x.every((y) => bounded(y, depth + 1))) ||
      (isObject(x) &&
        Object.keys(x).length < 40 &&
        Object.values(x).every((y) => bounded(y, depth + 1))));
  if (!bounded(v)) throw new Error("Слишком большой объём данных");
}
