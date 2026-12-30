import Link from "next/link";
import Image from "next/image";
import { requireStaff } from "@/lib/server/crm/auth";
import { db } from "@/lib/server/db";
import { listVehicles } from "@/lib/server/crm/vehicles";
import { vehicleReadiness } from "@/lib/domain/crm/vehicles";
import {
  formatVehiclePrice,
  formatVehicleTitle,
} from "@/lib/domain/vehicles/formatters";
import { buildLeadSummary } from "@/lib/domain/leads/summary";
export default async function Overview() {
  await requireStaff();
  const [vehicles, leads] = await Promise.all([
    listVehicles(),
    db().query(
      "SELECT id,data,received_at FROM crm_leads WHERE status='new' ORDER BY received_at LIMIT 5",
    ),
  ]);
  const newCount = Number(
    (await db().query("SELECT count(*) FROM crm_leads WHERE status='new'"))
      .rows[0].count,
  );
  const incomplete = vehicles.filter((v) =>
    vehicleReadiness(v.draft).some((i) => i.severity === "error"),
  );
  return (
    <>
      <div className="crm-heading">
        <div>
          <h1>Обзор</h1>
          <p>Объявления и обращения, которым нужно внимание.</p>
        </div>
        <Link className="crm-primary" href="/crm/listings/new">
          Добавить автомобиль
        </Link>
      </div>
      <div className="crm-metrics">
        <Link href="/crm/listings?status=published">
          Видны на сайте
          <strong>{vehicles.filter((v) => v.visible).length}</strong>
        </Link>
        <Link href="/crm/listings?status=draft">
          Черновики
          <strong>{vehicles.filter((v) => !v.published).length}</strong>
        </Link>
        <Link href="/crm/listings?status=hidden">
          Скрыты с сайта
          <strong>
            {vehicles.filter((v) => v.published && !v.visible).length}
          </strong>
        </Link>
        <Link href="/crm/leads?status=new">
          Новые заявки<strong>{newCount}</strong>
        </Link>
      </div>
      <div className="crm-columns">
        <section className="crm-panel">
          <h2>Необработанные обращения</h2>
          {leads.rows.length ? (
            <ul className="crm-list">
              {leads.rows.map((r) => (
                <li key={r.id}>
                  <Link href={`/crm/leads/${r.id}`}>
                    {r.data.contact.name} ·{" "}
                    {buildLeadSummary(r.data.snapshot).title}
                  </Link>
                  <small>
                    {new Date(r.received_at).toLocaleString("ru-RU", {
                      timeZone: "Europe/Minsk",
                    })}
                  </small>
                </li>
              ))}
            </ul>
          ) : (
            <p className="crm-note">
              Новых заявок нет. Здесь появятся новые обращения клиентов с сайта.
            </p>
          )}
          <Link href="/crm/leads">Все заявки</Link>
        </section>
        <section className="crm-panel">
          <h2>Готовность объявлений</h2>
          {incomplete.length ? (
            <ul className="crm-list">
              {incomplete.slice(0, 5).map((r) => (
                <li key={r.id}>
                  <Link href={`/crm/listings/${r.id}`}>
                    {formatVehicleTitle(r.draft).trim() || "Новый автомобиль"}
                  </Link>
                  <small>
                    {vehicleReadiness(r.draft)
                      .filter((i) => i.severity === "error")
                      .map((i) => i.label)
                      .join(". ")}
                  </small>
                </li>
              ))}
            </ul>
          ) : (
            vehicles.length ? <ul className="crm-list">
              {vehicles.slice(0, Math.max(1, leads.rows.length)).map(r => <li key={r.id}>
                <Link href={`/crm/listings/${r.id}`}>{formatVehicleTitle(r.draft)}</Link>
                <small>Обязательные поля заполнены · {r.visible ? "виден на сайте" : "можно публиковать"}</small>
              </li>)}
            </ul> : <p className="crm-note">Добавьте автомобиль, чтобы проверить готовность.</p>
          )}
          <Link href="/crm/listings">Открыть объявления</Link>
        </section>
      </div>
      <section className="crm-panel">
        <h2>Последние обновлённые автомобили</h2>
        {vehicles.length ? (
          <ul className="crm-list">
            {vehicles.slice(0, 3).map((r) => (
              <li key={r.id}>
                <Link className="crm-recent-row" href={`/crm/listings/${r.id}`}>
                  {r.draft.media[0] && (
                    <Image
                      unoptimized
                      src={
                        r.draft.media.find((m) => m.isPrimary)?.url ??
                        r.draft.media[0].url
                      }
                      width={72}
                      height={48}
                      alt=""
                    />
                  )}
                  <span>
                    <strong>
                      {formatVehicleTitle(r.draft).trim() || "Новый автомобиль"}
                    </strong>
                    <small>
                      {r.draft.identity.year} ·{" "}
                      {r.visible
                        ? "Виден на сайте"
                        : r.published
                          ? "Скрыт"
                          : "Черновик"}
                    </small>
                  </span>
                  <strong>{formatVehiclePrice(r.draft)}</strong>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className="crm-note">
            Добавьте первый автомобиль, чтобы подготовить его к публикации.
          </p>
        )}
      </section>
    </>
  );
}
