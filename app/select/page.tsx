import type { Metadata } from 'next'
import SelectionExperience from '@/components/selection/SelectionExperience'
import { getAvailableVehicles } from '@/lib/domain/vehicles/repository'

export const metadata: Metadata = {
  title: 'Персональный подбор автомобиля — AutoVed',
  description: 'Подберите автомобиль из текущего наличия AutoVed по бюджету, сценарию использования и обязательным требованиям.',
}

export default function SelectCarPage() {
  const inventory = getAvailableVehicles()

  return <SelectionExperience inventory={inventory} />
}
