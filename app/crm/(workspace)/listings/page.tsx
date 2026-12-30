import { requireStaff } from "@/lib/server/crm/auth";
import { listVehicles } from "@/lib/server/crm/vehicles";
import Listings from "@/components/crm/Listings";
export default async function ListingsPage() {
  await requireStaff();
  return <Listings records={await listVehicles()} />;
}
