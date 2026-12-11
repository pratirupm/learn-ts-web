export async function hashText(text: string): Promise<string> {
  return new Bun.CryptoHasher('sha256').update(text).digest('hex');
}

export async function writeAndRead(path: string, text: string): Promise<string> {
  await Bun.write(path, text);
  return Bun.file(path).text();
}

export function matches(pattern: string, cwd: string): string[] {
  return [...new Bun.Glob(pattern).scanSync({ cwd })].sort();
}
