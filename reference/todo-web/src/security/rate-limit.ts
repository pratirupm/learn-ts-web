type Bucket = { count: number; resetAt: number };

export class RateLimiter {
  private readonly buckets = new Map<string, Bucket>();

  constructor(private readonly now: () => number = () => Date.now()) {}

  allow(key: string, max: number, windowSeconds: number): boolean {
    const current = this.now();
    const bucket = this.buckets.get(key);
    if (!bucket || bucket.resetAt <= current) {
      this.buckets.set(key, { count: 1, resetAt: current + windowSeconds * 1000 });
      return true;
    }
    if (bucket.count >= max) return false;
    bucket.count += 1;
    return true;
  }

  reset(): void {
    this.buckets.clear();
  }
}
