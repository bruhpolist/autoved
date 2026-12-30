import Link from "next/link";
import { requireStaff } from "@/lib/server/crm/auth";
import { db } from "@/lib/server/db";
import MutationForm from "@/components/crm/MutationForm";
export default async function Clients({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  await requireStaff();
  const { q = "" } = await searchParams;
  const rows = (
    await db().query(
      "SELECT c.*,count(l.id)::int AS leads FROM crm_clients c LEFT JOIN crm_leads l ON l.client_id=c.id WHERE c.name ILIKE '%'||$1||'%' OR c.phone ILIKE '%'||$1||'%' GROUP BY c.id ORDER BY c.created_at DESC",
      [q],
    )
  ).rows;
  return (
    <>
      <div className="crm-heading">
        <div>
          <h1>Клиенты</h1>
          <p>
            Клиенты связываются с обращениями вручную, без объединения по имени.
          </p>
        </div>
      </div>
      <form className="crm-toolbar">
        <label>
          Поиск по имени или телефону
          <input name="q" defaultValue={q} />
        </label>
        <button>Найти</button>
      </form>
      <div className="crm-columns">
        <section className="crm-panel">
          <h2>Карточки клиентов</h2>
          {rows.length ? (
            <ul className="crm-list">
              {rows.map((c) => (
                <li key={c.id}>
                  <Link href={`/crm/clients/${c.id}`}>{c.name}</Link>
                  <small>
                    {c.phone} · {c.leads} обращений
                  </small>
                </li>
              ))}
            </ul>
          ) : (
            <p className="crm-note">
              Клиентов пока нет. Создайте карточку или свяжите клиента с
              принятой заявкой.
            </p>
          )}
        </section>
        <section className="crm-panel">
          <h2>Добавить клиента</h2>
          <MutationForm
            endpoint="/api/crm/clients"
            redirectTo="/crm/clients/[id]"
            fields={[
              { name: "name", label: "Имя", required: true },
              { name: "phone", label: "Телефон", required: true },
              { name: "telegram", label: "Telegram" },
              { name: "notes", label: "Заметки", type: "textarea" },
            ]}
          />
        </section>
      </div>
    </>
  );
}
