import Link from "next/link";
import { notFound } from "next/navigation";
import { requireStaff } from "@/lib/server/crm/auth";
import { db } from "@/lib/server/db";
import { buildLeadSummary } from "@/lib/domain/leads/summary";
import MutationForm from "@/components/crm/MutationForm";
import type { ServerLead } from "@/lib/domain/leads/types";
export default async function LeadDetail({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireStaff();
  const { id } = await params;
  if (!/^[a-f0-9-]{36}$/.test(id)) notFound();
  const row = (await db().query("SELECT * FROM crm_leads WHERE id=$1", [id]))
    .rows[0];
  if (!row) notFound();
  const lead = row.data as ServerLead;
  const summary = buildLeadSummary(lead.snapshot);
  const [staff, comments, clients, history] = await Promise.all([
    db().query(
      "SELECT id,username FROM crm_users WHERE active ORDER BY username",
    ),
    db().query(
      "SELECT c.*,u.username FROM crm_lead_comments c JOIN crm_users u ON u.id=c.actor_id WHERE lead_id=$1 ORDER BY created_at",
      [id],
    ),
    db().query("SELECT id,name,phone FROM crm_clients ORDER BY name"),
    db().query(
      "SELECT a.*,u.username FROM crm_audit a LEFT JOIN crm_users u ON u.id=a.actor_id WHERE entity_type='lead' AND entity_id=$1 ORDER BY created_at DESC",
      [id],
    ),
  ]);
  const endpoint = `/api/crm/leads/${id}`;
  return (
    <>
      <div className="crm-heading">
        <div>
          <Link href="/crm/leads">Все заявки</Link>
          <h1>{lead.contact.name}</h1>
          <p>
            {new Date(row.received_at).toLocaleString("ru-RU", {
              timeZone: "Europe/Minsk",
            })}
          </p>
        </div>
      </div>
      <div className="crm-detail-grid">
        <div>
          <section className="crm-panel">
            <h2>{summary.title}</h2>
            <dl className="crm-summary">
              <dt>Телефон</dt>
              <dd>
                <a href={`tel:${lead.contact.phone}`}>{lead.contact.phone}</a>
              </dd>
              <dt>Telegram</dt>
              <dd>{lead.contact.telegram || "Не указан"}</dd>
              <dt>Источник</dt>
              <dd>{lead.source}</dd>
              {summary.rows.map((r, i) => (
                <div key={i} className="contents">
                  <dt>{r.label}</dt>
                  <dd>{r.value}</dd>
                </div>
              ))}
            </dl>
            {lead.comment && (
              <>
                <h3 className="mt-5">Исходный комментарий</h3>
                <p className="whitespace-pre-wrap">{lead.comment}</p>
              </>
            )}
            {lead.snapshot.source === "vehicle_detail" && (
              <Link href={`/crm/listings/${lead.snapshot.vehicle.vehicleId}`}>
                Связанный автомобиль
              </Link>
            )}
            {lead.snapshot.source === "vehicle_compare" &&
              lead.snapshot.vehicles.map((v) => (
                <p key={v.vehicleId}>
                  <Link href={`/crm/listings/${v.vehicleId}`}>{v.title}</Link>
                </p>
              ))}
            {lead.snapshot.source === "vehicle_selection" &&
              lead.snapshot.recommendations.map((v) => (
                <p key={v.vehicleId}>
                  <Link href={`/crm/listings/${v.vehicleId}`}>{v.title}</Link>
                </p>
              ))}
          </section>
          <section className="crm-panel">
            <h2>Комментарии</h2>
            {comments.rows.map((c) => (
              <div className="crm-comment" key={c.id}>
                <small>
                  {c.username} ·{" "}
                  {new Date(c.created_at).toLocaleString("ru-RU", {
                    timeZone: "Europe/Minsk",
                  })}
                </small>
                <p>{c.text}</p>
              </div>
            ))}
            <MutationForm
              key={comments.rowCount}
              endpoint={endpoint}
              fields={[
                {
                  name: "comment",
                  label: "Добавить комментарий",
                  type: "textarea",
                  required: true,
                },
              ]}
              buttons={[{ value: "comment", label: "Добавить комментарий" }]}
            />
          </section>
          <section className="crm-panel">
            <h2>История обработки</h2>
            {history.rows.length ? (
              history.rows.map((h) => (
                <p key={h.id}>
                  <small>
                    {h.username} ·{" "}
                    {new Date(h.created_at).toLocaleString("ru-RU", {
                      timeZone: "Europe/Minsk",
                    })}
                  </small>
                  <br />
                  {h.details.status
                    ? `Статус: ${h.details.status}`
                    : h.details.commentAdded
                      ? "Добавлен комментарий"
                      : h.details.assigneeId
                        ? "Назначен сотрудник"
                        : "Обновлена связь с клиентом"}
                </p>
              ))
            ) : (
              <p className="crm-note">Заявка ещё не обрабатывалась.</p>
            )}
          </section>
        </div>
        <aside>
          <section className="crm-panel">
            <h2>Обработка заявки</h2>
            <MutationForm
              endpoint={endpoint}
              key={id}
              fields={[
                {
                  name: "status",
                  label: "Статус",
                  type: "select",
                  value: row.status,
                  options: Object.entries({
                    new: "Новая",
                    in_progress: "В работе",
                    waiting_client: "Ожидает клиента",
                    processed: "Обработана",
                  }).map(([value, label]) => ({ value, label })),
                },
                {
                  name: "assigneeId",
                  label: "Ответственный",
                  type: "select",
                  value: row.assignee_id ?? "",
                  options: [
                    { value: "", label: "Не назначен" },
                    ...staff.rows.map((u) => ({
                      value: u.id,
                      label: u.username,
                    })),
                  ],
                },
              ]}
            />
          </section>
          <section className="crm-panel">
            <h2>Клиент</h2>
            {row.client_id && (
              <p>
                <Link href={`/crm/clients/${row.client_id}`}>
                  Открыть карточку клиента
                </Link>
              </p>
            )}
            <p className="crm-note">
              Проверьте существующих клиентов по телефону. Связь создаётся
              только по вашему выбору.
            </p>
            <MutationForm
              endpoint={endpoint}
              key={row.client_id}
              fields={[
                {
                  name: "clientId",
                  label: "Связать с клиентом",
                  type: "select",
                  value: row.client_id ?? "",
                  options: [
                    { value: "", label: "Без связи" },
                    { value: "new", label: "Создать нового из обращения" },
                    ...clients.rows.map((c) => ({
                      value: c.id,
                      label: `${c.name} · ${c.phone}`,
                    })),
                  ],
                },
              ]}
            />
          </section>
        </aside>
      </div>
    </>
  );
}
