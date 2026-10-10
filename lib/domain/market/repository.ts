import type { MarketListing, MarketSearchDiagnostics, VehicleMarketProvider, VehicleMarketQuery } from './types'

export interface MarketSearchResult {
  listings: MarketListing[]
  diagnostics: MarketSearchDiagnostics
}

export function createMarketRepository(providers: VehicleMarketProvider[] = []) {
  return {
    providers,
    async searchMarketListings(query: VehicleMarketQuery): Promise<MarketSearchResult> {
      return searchMarketListings(query, providers)
    },
  }
}

export async function searchMarketListings(query: VehicleMarketQuery, providers: VehicleMarketProvider[] = []): Promise<MarketSearchResult> {
  const fetchedAt = new Date().toISOString()
  if (!providers.length) {
    return {
      listings: [],
      diagnostics: {
        providers: [],
        fetchedAt,
        rawCount: 0,
        comparableCount: 0,
        outlierCount: 0,
        providerFailures: [],
      },
    }
  }

  const settled = await Promise.all(providers.map(async (provider) => {
    try {
      return { provider: provider.id, listings: await provider.search(query), error: undefined }
    } catch (error) {
      return { provider: provider.id, listings: [] as MarketListing[], error: error instanceof Error ? error.message : 'provider_failed' }
    }
  }))

  const listings = settled.flatMap((result) => result.listings)
  return {
    listings,
    diagnostics: {
      providers: providers.map((provider) => provider.id),
      fetchedAt,
      rawCount: listings.length,
      comparableCount: 0,
      outlierCount: 0,
      providerFailures: settled
        .filter((result) => result.error)
        .map((result) => ({ provider: result.provider, reason: result.error ?? 'provider_failed' })),
    },
  }
}

