import 'server-only'

import { readFile } from 'node:fs/promises'
import type { AuthorizedMarketFeed, AuthorizedMarketFeedContext, ProviderObservationInput } from './types'

export class JsonMarketFeedAdapter implements AuthorizedMarketFeed {
  constructor(
    readonly id: string,
    private readonly filePath: string
  ) {}

  async fetchObservations(context?: AuthorizedMarketFeedContext): Promise<ProviderObservationInput[]> {
    void context
    const payload = JSON.parse(await readFile(this.filePath, 'utf8')) as unknown
    if (!isRecord(payload)) throw new Error('JSON feed root must be an object')
    if (payload.providerId && payload.providerId !== this.id) throw new Error('JSON feed providerId does not match adapter id')
    if (!Array.isArray(payload.listings)) throw new Error('JSON feed listings must be an array')
    return payload.listings.filter(isRecord)
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}
