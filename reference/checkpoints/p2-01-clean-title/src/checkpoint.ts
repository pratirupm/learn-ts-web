export function cleanTitle(raw: string): string {
  const title = raw.trim();
  if (!title) throw new Error('Task cannot be empty.');
  return title;
}
