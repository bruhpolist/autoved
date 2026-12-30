/** Input drafts retain their decimal separator and trailing zeroes. */
export function normalizeNumberInput(value: string) {
  return value.replace(/\s/g, "").replace(",", ".");
}

export function formatNumberInput(value: string | number, grouping = true) {
  const raw = normalizeNumberInput(String(value));
  const [integer, fraction] = raw.split(".");
  const grouped = grouping ? integer.replace(/\B(?=(\d{3})+(?!\d))/g, " ") : integer;
  return grouped + (fraction !== undefined ? `,${fraction}` : "");
}
