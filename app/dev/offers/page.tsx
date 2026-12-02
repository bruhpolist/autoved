import { notFound } from 'next/navigation'
import OfferSimulationClient from './OfferSimulationClient'

export default function DevOffersPage() {
  if (process.env.NODE_ENV === 'production') notFound()
  return <OfferSimulationClient />
}
