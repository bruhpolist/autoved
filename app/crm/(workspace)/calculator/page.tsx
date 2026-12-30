import {requireStaff} from "@/lib/server/crm/auth";
import {siteSettings} from "@/lib/server/crm/content";
import StaffCalculator from "@/components/crm/StaffCalculator";
export default async function CalculatorPage() {
  await requireStaff();
  return <StaffCalculator settings={await siteSettings()}/>;
}
