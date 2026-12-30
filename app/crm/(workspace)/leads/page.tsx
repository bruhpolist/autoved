import Link from "next/link";
import FormSelect from "@/components/crm/FormSelect";
import { requireStaff } from "@/lib/server/crm/auth";
import { db } from "@/lib/server/db";
import { buildLeadSummary } from "@/lib/domain/leads/summary";
export default async function Leads({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireStaff();
  const params = await searchParams;
  const status = typeof params.status === "string" ? params.status : "all";
  const source = typeof params.source === "string" ? params.source : "";
  const q = typeof params.q === "string" ? params.q : "";
  const page = Math.max(1, Number(params.page) || 1);
  const where =
    "WHERE ($1='all' OR status=$1) AND ($2='' OR data->>'source'=$2) AND ($3='' OR data->'contact'->>'name' ILIKE '%'||$3||'%' OR data->'contact'->>'phone' ILIKE '%'||$3||'%')";
  const args = [status, source, q];
  const [r, count] = await Promise.all([
    db().query(
      `SELECT * FROM crm_leads ${where} ORDER BY received_at DESC LIMIT 30 OFFSET $4`,
      [...args, (page - 1) * 30],
    ),
    db().query(`SELECT count(*) FROM crm_leads ${where}`, args),
  ]);
  const total = Number(count.rows[0].count);
  const statuses = {
    all: "Все",
    new: "Новые",
    in_progress: "В работе",
    waiting_client: "Ожидают клиента",
    processed: "Обработаны",
  };
  const href = (p: number) =>
    `/crm/leads?${new URLSearchParams({ status, source, q, page: String(p) })}`;
  return (
    <>
      <div className="crm-heading">
        <div>
          <h1>Заявки</h1>
          <p>{total} обращений по выбранным фильтрам</p>
        </div>
      </div>
      <form className="crm-toolbar">
        <label>
          Поиск
          <input name="q" defaultValue={q} placeholder="Имя или телефон" />
        </label>
        <FormSelect key={`status-${status}`} label="Статус" name="status" defaultValue={status}
          options={Object.entries(statuses).map(([value,label]) => ({value,label}))} />
        <FormSelect key={`source-${source}`} label="Источник" name="source" defaultValue={source} options={Object.entries({
          "":"Все формы",vehicle_detail:"Карточка авто",vehicle_selection:"Подбор",vehicle_compare:"Сравнение",
          import_calculator:"Пригон",sell_vehicle:"Продажа",general:"Общее обращение",
        }).map(([value,label]) => ({value,label}))} />
        <button>Найти</button>
      </form>
      <div className="crm-table-scroll" tabIndex={0}>
        <table className="crm-table">
          <thead>
            <tr>
              <th>Клиент</th>
              <th>Обращение</th>
              <th>Статус</th>
              <th>Дата</th>
            </tr>
          </thead>
          <tbody>
            {r.rows.map((lead) => (
              <tr key={lead.id}>
                <td>
                  <Link href={`/crm/leads/${lead.id}`}>
                    {lead.data.contact.name}
                  </Link>
                  <small className="block">{lead.data.contact.phone}</small>
                </td>
                <td className="max-w-80 whitespace-normal">
                  {buildLeadSummary(lead.data.snapshot).title}
                </td>
                <td><span className="crm-status" data-status={lead.status}>{statuses[lead.status as keyof typeof statuses]}</span></td>
                <td>
                  {new Date(lead.received_at).toLocaleString("ru-RU", {
                    timeZone: "Europe/Minsk",
                  })}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {!r.rows.length && (
          <div className="crm-empty">
            <h2>Заявок пока нет</h2>
            <p>Здесь появятся принятые обращения клиентов с сайта.</p>
          </div>
        )}
      </div>
      {total > 30 && (
        <div className="crm-pagination">
          {page > 1 && <Link href={href(page - 1)}>Назад</Link>}
          <span>Страница {page}</span>
          {page * 30 < total && <Link href={href(page + 1)}>Далее</Link>}
        </div>
      )}
    </>
  );
}
