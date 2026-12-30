export interface JsonBodySuccess {
  ok: true
  value: unknown
}

export interface JsonBodyFailure {
  ok: false
  status: 400 | 413
  error: string
}

export type JsonBodyResult = JsonBodySuccess | JsonBodyFailure

export async function readJsonBody(request: Request, maxBytes: number): Promise<JsonBodyResult> {
  const body = await readTextBody(request, maxBytes)
  return body.ok ? parseJson(body.value) : body
}

export async function readTextBody(request: Pick<Request, "headers" | "body">, maxBytes: number): Promise<{ ok: true; value: string } | JsonBodyFailure> {
  const declaredLength = Number(request.headers.get('content-length') ?? 0)
  if (Number.isFinite(declaredLength) && declaredLength > maxBytes) {
    return { ok: false, status: 413, error: 'Payload too large' }
  }

  if (!request.body) {
    return { ok: true, value: '' }
  }

  const reader = request.body.getReader()
  const chunks: Uint8Array[] = []
  let total = 0

  try {
    while (true) {
      const { done, value } = await reader.read()
      if (done) break
      if (!value) continue

      total += value.byteLength
      if (total > maxBytes) {
        await reader.cancel().catch(() => undefined)
        return { ok: false, status: 413, error: 'Payload too large' }
      }
      chunks.push(value)
    }
  } catch {
    return { ok: false, status: 400, error: 'Invalid request body' }
  }

  const buffer = new Uint8Array(total)
  let offset = 0
  for (const chunk of chunks) {
    buffer.set(chunk, offset)
    offset += chunk.byteLength
  }

  return { ok: true, value: new TextDecoder().decode(buffer) }
}

function parseJson(raw: string): JsonBodyResult {
  try {
    return { ok: true, value: JSON.parse(raw) }
  } catch {
    return { ok: false, status: 400, error: 'Invalid JSON' }
  }
}
