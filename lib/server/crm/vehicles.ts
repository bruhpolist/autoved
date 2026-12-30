import "server-only";
import { db, transaction, audit } from "../db";
import {
  emptyVehicle,
  mergeVehicle,
  vehicleReadiness,
  type VehicleRecord,
} from "@/lib/domain/crm/vehicles";
import type { Vehicle } from "@/lib/domain/vehicles/types";
export class CrmError extends Error {
  constructor(
    message: string,
    public status = 400,
  ) {
    super(message);
  }
}
type Row = {
  id: string;
  slug: string;
  draft: Vehicle;
  published: Vehicle | null;
  visible: boolean;
  version: number;
  updated_at: Date;
  published_at: Date | null;
};
const record = (r: Row): VehicleRecord => ({
  id: r.id,
  slug: r.slug,
  draft: r.draft,
  published: r.published,
  visible: r.visible,
  version: r.version,
  updatedAt: r.updated_at.toISOString(),
  publishedAt: r.published_at?.toISOString() ?? null,
});
export async function listVehicles() {
  return (
    await db().query<Row>(
      "SELECT * FROM crm_vehicles ORDER BY updated_at DESC,id",
    )
  ).rows.map(record);
}
export async function getVehicleRecord(id: string) {
  const r = await db().query<Row>("SELECT * FROM crm_vehicles WHERE id=$1", [
    id,
  ]);
  return r.rows[0] ? record(r.rows[0]) : null;
}
function publicProjection(v: Vehicle): Vehicle {
  const result = structuredClone(v);
  delete result.identity.vin;
  return result;
}
export async function publicVehicles(): Promise<Vehicle[]> {
  return (
    await db().query<{ published: Vehicle }>(
      "SELECT published FROM crm_vehicles WHERE visible AND published IS NOT NULL ORDER BY created_at,id",
    )
  ).rows.map((r) => publicProjection(r.published));
}
export async function publicVehicle(id: string) {
  const r = await db().query<{ published: Vehicle }>(
    "SELECT published FROM crm_vehicles WHERE visible AND published IS NOT NULL AND (id=$1 OR slug=$1)",
    [id],
  );
  return r.rows[0] ? publicProjection(r.rows[0].published) : undefined;
}
export async function saveVehicle(
  actor: string,
  id: string,
  patch: unknown,
  version: number,
  action: string,
) {
  return transaction(async (client) => {
    const old = await client.query<Row>(
      "SELECT * FROM crm_vehicles WHERE id=$1 FOR UPDATE",
      [id],
    );
    const row = old.rows[0];
    if (row && row.version !== version)
      throw new CrmError(
        "Автомобиль изменён другим сотрудником. Откройте актуальную версию, сохранив свои изменения.",
        409,
      );
    if (!row && version !== 0) throw new CrmError("Автомобиль не найден", 404);
    if (!["save", "publish", "hide", "show"].includes(action))
      throw new CrmError("Неизвестное действие");
    if ((action === "hide" || action === "show") && !row)
      throw new CrmError("Автомобиль не найден", 404);
    const draft =
      action === "hide" || action === "show"
        ? row!.draft
        : mergeVehicle(row?.draft ?? emptyVehicle(id), patch);
    if (row && draft.slug !== row.slug && row.published)
      throw new CrmError(
        "Slug опубликованного автомобиля менять нельзя: он используется в ссылках",
      );
    if (action === "publish") {
      const errors = vehicleReadiness(draft).filter(
        (i) => i.severity === "error",
      );
      if (errors.length)
        throw new CrmError(errors.map((i) => i.label).join(". "), 422);
    }
    if (action === "show" && !row?.published)
      throw new CrmError("Сначала опубликуйте автомобиль", 422);
    for (const media of draft.media.filter((m) =>
      m.url.startsWith("/api/media/"),
    )) {
      if (
        !(
          await client.query("SELECT id FROM crm_media WHERE id=$1", [
            media.url.split("/").pop(),
          ])
        ).rowCount
      )
        throw new CrmError("Фотография не найдена", 422);
    }
    const published = action === "publish" ? draft : (row?.published ?? null);
    const visible =
      action === "publish" || action === "show"
        ? true
        : action === "hide"
          ? false
          : (row?.visible ?? false);
    if (!row)
      await client.query(
        "INSERT INTO crm_vehicles(id,slug,draft,published,visible,published_at) VALUES($1,$2,$3,$4,$5,CASE WHEN $5 THEN now() END)",
        [
          id,
          draft.slug,
          JSON.stringify(draft),
          published ? JSON.stringify(published) : null,
          visible,
        ],
      );
    else
      await client.query(
        "UPDATE crm_vehicles SET slug=$2,draft=$3,published=$4,visible=$5,version=version+1,updated_at=now(),published_at=CASE WHEN $6 THEN now() ELSE published_at END WHERE id=$1",
        [
          id,
          draft.slug,
          JSON.stringify(draft),
          published ? JSON.stringify(published) : null,
          visible,
          action === "publish",
        ],
      );
    await audit(client, actor, "vehicle", id, action, {
      before: row?.draft ?? null,
      after: draft,
      visible,
    });
    return id;
  });
}
