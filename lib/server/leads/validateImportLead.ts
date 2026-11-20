import type { ImportLeadRequest } from '../../domain/calculators/import-lead'
import { validateLeadRequest } from './validation'

export type ImportLeadValidationResult =
  | { ok: true; value: ImportLeadRequest }
  | { ok: false; status: number; error: string }

export function validateImportLeadRequest(value: unknown): ImportLeadValidationResult {
  const validation = validateLeadRequest(value)
  if (validation.ok === false) return validation
  if (validation.value.snapshot.source !== 'import_calculator') {
    return { ok: false, status: 400, error: 'Некорректный источник заявки' }
  }
  return { ok: true, value: validation.value as ImportLeadRequest }
}
