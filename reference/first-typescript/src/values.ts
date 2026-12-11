export function formatPrice(cents: number, symbol = '$'): string {
  return `${symbol}${(cents / 100).toFixed(2)}`;
}

export function cleanTitle(raw: string): string {
  const title = raw.trim();
  if (!title) throw new Error('Task cannot be empty.');
  return title;
}
