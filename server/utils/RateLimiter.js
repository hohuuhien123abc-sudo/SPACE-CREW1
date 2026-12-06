// Token bucket rate limiter keyed by string.
export class RateLimiter {
  constructor(now = Date.now) { this.now = now; this.buckets = new Map(); }
  allow(key, { rate = 10, burst = 20 } = {}, cost = 1) {
    const t = this.now();
    let b = this.buckets.get(key);
    if (!b) { b = { tokens: burst, t }; this.buckets.set(key, b); }
    b.tokens = Math.min(burst, b.tokens + ((t - b.t) / 1000) * rate);
    b.t = t;
    if (b.tokens < cost) return false;
    b.tokens -= cost;
    return true;
  }
  clear(prefix) { for (const k of this.buckets.keys()) if (k.startsWith(prefix)) this.buckets.delete(k); }
  sweep(maxIdleMs = 600_000) { const t = this.now(); for (const [k, b] of this.buckets) if (t - b.t > maxIdleMs) this.buckets.delete(k); }
}
