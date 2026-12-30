import HomeExperience from "@/components/HomeExperience"
import {publicVehicles} from "@/lib/server/crm/vehicles"
import {siteSettings,homeContent} from "@/lib/server/crm/content"
export default async function HomePage() {const [vehicles,content,settings]=await Promise.all([publicVehicles(),homeContent(),siteSettings()]);return <HomeExperience telegramUrl={settings.telegramUrl} vehicles={vehicles.filter(v=>v.availability.status==="available")} {...content}/>}
