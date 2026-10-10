import { createHash, timingSafeEqual } from 'node:crypto'

export function timingSafeTokenEqual(expected: string | undefined, provided: string | undefined) {
  if (!expected || !provided) return false
  const expectedHash = createHash('sha256').update(expected).digest()
  const providedHash = createHash('sha256').update(provided).digest()
  return timingSafeEqual(expectedHash, providedHash)
}

export function bearerToken(request: Request) {
  const header = request.headers.get('authorization') ?? ''
  const match = header.match(/^Bearer\s+(.+)$/i)
  return match?.[1]?.trim()
}
