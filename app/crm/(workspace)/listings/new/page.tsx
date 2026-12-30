import { randomUUID } from "node:crypto";
import { requireStaff } from "@/lib/server/crm/auth";
import { emptyVehicle } from "@/lib/domain/crm/vehicles";
import VehicleEditor from "@/components/crm/VehicleEditor";
import { siteSettings } from "@/lib/server/crm/content";
export default async function NewPage() {
  await requireStaff();
  const id = randomUUID();
  const draft = emptyVehicle(id);
  draft.availability.location = (await siteSettings()).location;
  return (
    <VehicleEditor
      initial={{
        id,
        slug: id,
        draft,
        published: null,
        visible: false,
        version: 0,
        updatedAt: new Date().toISOString(),
        publishedAt: null,
      }}
    />
  );
}
