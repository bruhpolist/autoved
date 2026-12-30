import Header from "@/components/Header"
import Footer from "@/components/Footer"
import {siteSettings} from "@/lib/server/crm/content"
import SiteSettingsProvider from "@/components/SiteSettingsProvider"
export const dynamic = "force-dynamic"
export default async function PublicLayout({children}:{children:React.ReactNode}) {
 const settings=await siteSettings()
 return <SiteSettingsProvider settings={settings}><Header telegramUrl={settings.telegramUrl} />{children}<Footer settings={settings}/></SiteSettingsProvider>
}
