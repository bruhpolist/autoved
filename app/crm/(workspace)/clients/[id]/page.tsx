import Link from "next/link";
import { notFound } from "next/navigation";
import { requireStaff } from "@/lib/server/crm/auth";
import { db } from "@/lib/server/db";
import MutationForm from "@/components/crm/MutationForm";
import { buildLeadSummary } from "@/lib/domain/leads/summary";
export default async function Client({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireStaff();
  const { id } = await params;
  if (!/^[a-f0-9-]{36}$/.test(id)) notFound();
  const c = (await db().query("SELECT * FROM crm_clients WHERE id=$1", [id]))
    .rows[0];
  if (!c) notFound();
  const leads = await db().query(
    "SELECT id,data,received_at FROM crm_leads WHERE client_id=$1 ORDER BY received_at DESC",
    [id],
  );
  return (
    <>
      <div className="crm-heading">
        <div>
          <Link href="/crm/clients">Все клиенты</Link>
          <h1>{c.name}</h1>
        </div>
      </div>
      <div className="crm-columns">
        <section className="crm-panel">
          <h2>Контакты и заметки</h2>
          <MutationForm
            endpoint={`/api/crm/clients/${id}`}
            fields={[
              { name: "name", label: "Имя", value: c.name, required: true },
              {
                name: "phone",
                label: "Телефон",
                value: c.phone,
                required: true,
              },
              { name: "telegram", label: "Telegram", value: c.telegram ?? "" },
              {
                name: "notes",
                label: "Заметки",
                type: "textarea",
                value: c.notes,
              },
            ]}
          />
        </section>
        <section className="crm-panel">
          <h2>Обращения и интересующие автомобили</h2>
          {leads.rows.length ? (
            <ul className="crm-list">
              {leads.rows.map((l) => (
                <li key={l.id}>
                  <Link href={`/crm/leads/${l.id}`}>
                    {buildLeadSummary(l.data.snapshot).title}
                  </Link>
                  <small>
                    {new Date(l.received_at).toLocaleString("ru-RU", {
                      timeZone: "Europe/Minsk",
                    })}
                  </small>
                </li>
              ))}
            </ul>
          ) : (
            <p className="crm-note">
              Обращений пока нет. Выберите клиента в карточке заявки.
            </p>
          )}
        </section>
      </div>
    </>
  );
}
