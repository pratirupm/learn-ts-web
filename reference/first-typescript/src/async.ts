export type Loader = (id: number) => Promise<string>;

export async function loadTitles(loader: Loader, ids: number[]): Promise<string[]> {
  return Promise.all(ids.map((id) => loader(id)));
}

export function delay(milliseconds: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, milliseconds));
}
