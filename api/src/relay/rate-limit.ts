import { HttpException, Injectable } from '@nestjs/common';

type Bucket = {
  count: number;
  resetAt: number;
};

@Injectable()
export class RateLimitService {
  private readonly buckets = new Map<string, Bucket>();
  readonly windowMs = 60_000;
  readonly maxHits = 120;

  hit(key: string) {
    const now = Date.now();
    const current = this.buckets.get(key);
    if (!current || current.resetAt <= now) {
      this.buckets.set(key, { count: 1, resetAt: now + this.windowMs });
      this.prune(now);
      return;
    }
    current.count += 1;
    if (current.count > this.maxHits) {
      throw new HttpException(
        {
          status: 'error',
          message: 'Too many requests. Wait a moment and try again.',
        },
        429,
      );
    }
  }

  resetForTests() {
    this.buckets.clear();
  }

  private prune(now: number) {
    if (this.buckets.size < 1000) return;
    for (const [key, bucket] of this.buckets) {
      if (bucket.resetAt <= now) this.buckets.delete(key);
    }
  }
}
