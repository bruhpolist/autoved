import Link from "next/link";
import { requireStaff } from "@/lib/server/crm/auth";
import { db } from "@/lib/server/db";
import { availabilityLabels } from "@/lib/domain/crm/vehicles";
export default async function Analytics({
  searchParams,
}: {
  searchParams: Promise<{ days?: string }>;
}) {
  await requireStaff();
  const { days: query } = await searchParams;
  const days = query === "7" ? 7 : 30;
  const [sources, statuses, inventory] = await Promise.all([
    db().query(
      "SELECT data->>'source' AS source,count(*)::int AS total FROM crm_leads WHERE received_at>=now()-make_interval(days=>$1) GROUP BY data->>'source' ORDER BY count(*) DESC",
      [days],
    ),
    db().query(
      "SELECT status,count(*)::int AS total FROM crm_leads WHERE received_at>=now()-make_interval(days=>$1) GROUP BY status",
      [days],
    ),
    db().query(
      "SELECT published->'availability'->>'status' AS status,count(*)::int AS total FROM crm_vehicles WHERE visible GROUP BY published->'availability'->>'status'",
    ),
  ]);
  const labels: Record<string, string> = {
    vehicle_detail: "Карточка автомобиля",
    vehicle_selection: "Подбор",
    vehicle_compare: "Сравнение",
    import_calculator: "Пригон",
    sell_vehicle: "Продажа",
    general: "Общее обращение",
  };
  return (
    <>
      <div className="crm-heading">
        <div>
          <h1>Аналитика</h1>
          <p>
            Принятые заявки за последние {days} дней. Время отображается по
            Минску.
          </p>
        </div>
      </div>
      <nav className="crm-filter-links" aria-label="Период">
        <Link href="?days=7" aria-current={days === 7 ? "page" : undefined}>
          7 дней
        </Link>
        <Link href="?days=30" aria-current={days === 30 ? "page" : undefined}>
          30 дней
        </Link>
      </nav>
      <div className="crm-metrics">
        <div>
          Принятые заявки
          <strong>{sources.rows.reduce((s, r) => s + r.total, 0)}</strong>
        </div>
        <div>
          Обработано
          <strong>
            {statuses.rows.find((r) => r.status === "processed")?.total ?? 0}
          </strong>
        </div>
        <div>
          Просмотры<strong>—</strong>
        </div>
        <div>
          Конверсия<strong>—</strong>
        </div>
      </div>
      <div className="crm-columns">
        <section className="crm-panel">
          <h2>Источники заявок</h2>
          {sources.rows.length ? (
            <ul className="crm-list">
              {sources.rows.map((r) => (
                <li key={r.source} className="flex justify-between gap-4">
                  <span>{labels[r.source] ?? r.source}</span>
                  <strong className="tabular-nums">{r.total}</strong>
                </li>
              ))}
            </ul>
          ) : (
            <p className="crm-note">За этот период принятых заявок нет.</p>
          )}
          <p className="crm-note mt-4">
            Считаются записи, доставленные в Telegram и сохранённые в базе.
            Количество заявок не равно количеству клиентов.
          </p>
        </section>
        <section className="crm-panel">
          <h2>Опубликованные автомобили</h2>
          <ul className="crm-list">
            {Object.entries(availabilityLabels).map(([k, v]) => (
              <li key={k} className="flex justify-between">
                <span>{v}</span>
                <strong className="tabular-nums">
                  {inventory.rows.find((r) => r.status === k)?.total ?? 0}
                </strong>
              </li>
            ))}
          </ul>
        </section>
      </div>
      <section className="crm-panel">
        <h2>Просмотры и конверсия пока не измеряются</h2>
        <p className="crm-note">
          Сайт ещё не собирает события просмотра автомобилей. После подключения
          событий появится статистика за период сбора. Исторические просмотры
          восстановить из заявок нельзя.
        </p>
      </section>
    </>
  );
}
