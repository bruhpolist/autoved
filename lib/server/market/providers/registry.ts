import 'server-only'

import type { MarketSearchProvider } from './types'
import { KufarMarketSearchProvider } from './kufar/provider'

const registeredSearchProviders = new Map<string, MarketSearchProvider>()

export function registerMarketSearchProvider(provider: MarketSearchProvider) {
  registeredSearchProviders.set(provider.id, provider)
}

export function getEnabledMarketSearchProviders() {
  const providers: MarketSearchProvider[] = []
  const diagnostics = getMarketProviderRegistryDiagnostics()

  if (diagnostics.kufarEnabled) {
    const provider = registeredSearchProviders.get('kufar') ?? new KufarMarketSearchProvider()
    if (provider) providers.push(provider)
  }

  logMarketProviderRegistry({
    ...diagnostics,
    enabledSearchProviders: providers.map((provider) => provider.id),
  })

  return providers
}

export function getMarketProviderRegistryDiagnostics() {
  const kufarConfigured = process.env.MARKET_KUFAR_ENABLED !== undefined
  const kufarEnabled = process.env.MARKET_KUFAR_ENABLED === 'true'
  const customRegisteredSearchProviders = [...registeredSearchProviders.keys()]
  const builtInAvailableSearchProviders = ['kufar']
  return {
    kufarConfigured,
    kufarEnabled,
    customRegisteredSearchProviders,
    builtInAvailableSearchProviders,
    registeredSearchProviders: customRegisteredSearchProviders,
    enabledSearchProviders: kufarEnabled ? ['kufar'] : [],
  }
}

function logMarketProviderRegistry(diagnostics: ReturnType<typeof getMarketProviderRegistryDiagnostics>) {
  if (process.env.NODE_ENV !== 'development') return
  console.info('market_provider_registry', JSON.stringify(diagnostics))
}
