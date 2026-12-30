import Link from "next/link";
import { notFound } from "next/navigation";
import { requireStaff } from "@/lib/server/crm/auth";
import { db } from "@/lib/server/db";
import ContentForm from "@/components/crm/ContentForm";
export default async function EditContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireStaff();
  const { id } = await params;
  const row = (await db().query("SELECT * FROM crm_content WHERE id=$1", [id]))
    .rows[0];
  if (!row) notFound();
  return (
    <>
      <div className="crm-heading">
        <div>
          <Link href="/crm/content">Все материалы</Link>
          <h1>
            {row.kind === "delivery"
              ? "История доставки"
              : "Статья для главной"}
          </h1>
          <p>
            {row.visible
              ? "Опубликовано на главной"
              : row.published
                ? "Скрыто с сайта"
                : "Черновик"}
          </p>
        </div>
      </div>
      <section className="crm-panel max-w-3xl">
        <h2>Содержание материала</h2>
        <ContentForm
          key={id}
          id={id}
          kind={row.kind}
          data={row.draft}
          version={row.version}
          visible={row.visible}
        />
      </section>
    </>
  );
}
