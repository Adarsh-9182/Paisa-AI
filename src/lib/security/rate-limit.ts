export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  resetAt: number; // Unix timestamp in ms
}

export interface RateLimiter {
  check(key: string): Promise<RateLimitResult>;
  reset(key: string): Promise<void>;
}

interface WindowEntry {
  count: number;
  windowStart: number;
}

/**
 * In-memory rate limiter using a fixed-window algorithm.
 * Suitable for dev/single-node; swap for Upstash in prod.
 */
export function createMemoryRateLimiter(opts: {
  maxRequests: number;
  windowMs: number;
}): RateLimiter {
  const { maxRequests, windowMs } = opts;
  const store = new Map<string, WindowEntry>();

  return {
    async check(key: string): Promise<RateLimitResult> {
      const now = Date.now();
      const entry = store.get(key);

      if (!entry || now - entry.windowStart >= windowMs) {
        // Start a new window
        store.set(key, { count: 1, windowStart: now });
        return {
          allowed: true,
          remaining: maxRequests - 1,
          resetAt: now + windowMs,
        };
      }

      entry.count += 1;
      const allowed = entry.count <= maxRequests;
      return {
        allowed,
        remaining: Math.max(0, maxRequests - entry.count),
        resetAt: entry.windowStart + windowMs,
      };
    },

    async reset(key: string): Promise<void> {
      store.delete(key);
    },
  };
}
