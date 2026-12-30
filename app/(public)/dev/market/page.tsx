import { notFound } from 'next/navigation'
import MarketDebugClient from './MarketDebugClient'

export default function DevMarketPage() {
  if (process.env.NODE_ENV === 'production') notFound()
  return <MarketDebugClient />
}
