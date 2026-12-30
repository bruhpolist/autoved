import { requireStaff } from "@/lib/server/crm/auth";
import CrmShell from "@/components/crm/CrmShell";
import { db } from "@/lib/server/db";
export default async function Workspace({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await requireStaff();
  const { rows } = await db().query("SELECT (SELECT count(*)::integer FROM crm_vehicles) AS vehicles, (SELECT count(*)::integer FROM crm_leads WHERE status='new') AS leads");
  return <CrmShell username={user.username} counts={rows[0]}>{children}</CrmShell>;
}
