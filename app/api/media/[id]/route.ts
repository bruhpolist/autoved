import { db } from "@/lib/server/db";
import { currentStaff } from "@/lib/server/crm/auth";
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  if (!/^[a-f0-9-]{36}$/.test(id)) return new Response(null, { status: 404 });
  const url = `/api/media/${id}`;
  const visible = await db().query(
    "SELECT 1 FROM crm_vehicles WHERE visible AND published @> $1::jsonb UNION ALL SELECT 1 FROM crm_content WHERE visible AND published->>'image'=$2 LIMIT 1",
    [JSON.stringify({ media: [{ url }] }), url],
  );
  if (!visible.rowCount && !(await currentStaff()))
    return new Response(null, { status: 404 });
  const r = await db().query<{ bytes: Buffer; mime: string }>(
    "SELECT bytes,mime FROM crm_media WHERE id=$1",
    [id],
  );
  if (!r.rows[0]) return new Response(null, { status: 404 });
  return new Response(new Uint8Array(r.rows[0].bytes), {
    headers: {
      "Content-Type": r.rows[0].mime,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
