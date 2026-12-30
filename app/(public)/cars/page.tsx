import CarsExperience from "@/components/vehicles/CarsExperience"
import {publicVehicles} from "@/lib/server/crm/vehicles"
export default async function CarsPage() { const vehicles=await publicVehicles(); return <CarsExperience vehicles={vehicles.filter(v=>v.availability.status === "available")}/> }
