import { requireStaff } from "@/lib/server/crm/auth";
import ContentForm from "@/components/crm/ContentForm";
export default async function NewContent({
  searchParams,
}: {
  searchParams: Promise<{ kind?: string }>;
}) {
  await requireStaff();
  const { kind } = await searchParams;
  return (
    <>
      <div className="crm-heading">
        <h1>
          {kind === "article"
            ? "Новая статья для главной"
            : "Новая история доставки"}
        </h1>
      </div>
      <section className="crm-panel max-w-3xl">
        <h2>Содержание материала</h2>
        <ContentForm
          kind={kind === "article" ? "article" : "delivery"}
          data={{}}
          version={0}
          visible={false}
        />
      </section>
    </>
  );
}
