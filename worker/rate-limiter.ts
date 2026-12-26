/** A bucket per connection: `burst` calls at once, then `perSecond`. */
export class RateLimiter {
  private readonly buckets = new WeakMap<WebSocket, { left: number; at: number }>();
  private readonly burst: number;
  private readonly perSecond: number;

  constructor(burst: number, perSecond: number) {
    this.burst = burst;
    this.perSecond = perSecond;
  }

  allow(socket: WebSocket): boolean {
    const now = Date.now();
    const bucket = this.buckets.get(socket) ?? { left: this.burst, at: now };
    const left = Math.min(this.burst, bucket.left + ((now - bucket.at) / 1000) * this.perSecond);
    const isAllowed = left >= 1;
    this.buckets.set(socket, { left: isAllowed ? left - 1 : left, at: now });
    return isAllowed;
  }
}
