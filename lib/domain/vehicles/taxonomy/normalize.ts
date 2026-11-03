export function normalizeVehicleSearchText(value: string) {
  return value
    .trim()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLocaleLowerCase('ru-RU')
    .replace(/\s+/g, ' ')
}

export function rankVehicleText(label: string, query: string) {
  const normalizedLabel = normalizeVehicleSearchText(label)
  const normalizedQuery = normalizeVehicleSearchText(query)
  if (!normalizedQuery) return 10
  if (normalizedLabel === normalizedQuery) return 0
  if (normalizedLabel.startsWith(normalizedQuery)) return 1
  if (normalizedLabel.split(/[\s-]+/).some((part) => part.startsWith(normalizedQuery))) return 2
  if (normalizedLabel.includes(normalizedQuery)) return 3
  return Number.POSITIVE_INFINITY
}
