import type { Metadata } from 'next'
import SelectionExperience from '@/components/selection/SelectionExperience'
import {publicVehicles} from '@/lib/server/crm/vehicles'

export const metadata: Metadata = {
  title: 'Персональный подбор автомобиля — AutoVed',
  description: 'Подберите автомобиль из текущего наличия AutoVed по бюджету, сценарию использования и обязательным требованиям.',
}

export default async function SelectCarPage() {
  const inventory = (await publicVehicles()).filter(v=>v.availability.status==='available')

  return <SelectionExperience inventory={inventory} />
}
