import { notFound } from "next/navigation";
import { requireStaff } from "@/lib/server/crm/auth";
import { getVehicleRecord } from "@/lib/server/crm/vehicles";
import VehicleEditor from "@/components/crm/VehicleEditor";
import { db } from "@/lib/server/db";
export default async function EditPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireStaff();
  const { id } = await params;
  const record = await getVehicleRecord(id);
  if (!record) notFound();
  const log = await db().query(
    "SELECT a.action,a.created_at,u.username FROM crm_audit a LEFT JOIN crm_users u ON u.id=a.actor_id WHERE entity_type=$1 AND entity_id=$2 ORDER BY a.created_at DESC LIMIT 20",
    ["vehicle", id],
  );
  return (
    <>
      <VehicleEditor key={record.id} initial={record} />
      <section className="crm-panel">
        <h2>История изменений</h2>
        {log.rows.length ? (
          log.rows.map((r, i) => (
            <p key={i}>
              {new Date(r.created_at).toLocaleString("ru-RU", {
                timeZone: "Europe/Minsk",
              })}{" "}
              · {r.username} ·{" "}
              {{
                save: "Сохранён черновик",
                publish: "Публикация",
                hide: "Скрыт с сайта",
                show: "Возвращён на сайт",
              }[r.action as string] ?? r.action}
            </p>
          ))
        ) : (
          <p className="crm-note">Изменений через CRM пока нет.</p>
        )}
      </section>
    </>
  );
}
