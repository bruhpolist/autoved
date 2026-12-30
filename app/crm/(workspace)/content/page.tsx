import Link from "next/link";
import { requireStaff } from "@/lib/server/crm/auth";
import { db } from "@/lib/server/db";
export default async function Content() {
  await requireStaff();
  const rows = (await db().query("SELECT * FROM crm_content ORDER BY kind,id"))
    .rows;
  return (
    <>
      <div className="crm-heading">
        <div>
          <h1>Истории и контент</h1>
          <p>Материалы, которые отображаются на главной странице.</p>
        </div>
      </div>
      <div className="crm-filter-links">
        <Link className="crm-primary" href="/crm/content/new?kind=delivery">
          Добавить историю доставки
        </Link>
        <Link href="/crm/content/new?kind=article">
          Добавить статью для главной
        </Link>
      </div>
      <div className="crm-columns">
        {["delivery", "article"].map((kind) => (
          <section className="crm-panel" key={kind}>
            <h2>
              {kind === "delivery"
                ? "Недавно доставленные автомобили"
                : "Статьи и советы"}
            </h2>
            <ul className="crm-list">
              {rows
                .filter((r) => r.kind === kind)
                .map((r) => (
                  <li key={r.id}>
                    <Link href={`/crm/content/${r.id}`}>
                      {r.draft.title ??
                        `${r.draft.make} ${r.draft.model} ${r.draft.year}`}
                    </Link>
                    <small>
                      {r.visible
                        ? "Опубликовано"
                        : r.published
                          ? "Скрыто"
                          : "Черновик"}
                    </small>
                  </li>
                ))}
            </ul>
            {!rows.some((r) => r.kind === kind) && (
              <p className="crm-note">Материалов пока нет.</p>
            )}
          </section>
        ))}
      </div>
    </>
  );
}
