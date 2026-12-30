import type {MetadataRoute} from "next"
import {publicVehicles} from "@/lib/server/crm/vehicles"
export const dynamic="force-dynamic"
export default async function sitemap():Promise<MetadataRoute.Sitemap> {const base=process.env.NEXT_PUBLIC_SITE_URL??"https://autoved.by";const vehicles=await publicVehicles();return [...["","/cars","/select","/compare","/import","/sell"].map(route=>({url:`${base}${route}`})),...vehicles.map(v=>({url:`${base}/cars/${v.slug}`}))]}
