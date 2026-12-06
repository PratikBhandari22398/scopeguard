interface RateLimitBucket {
  timestamps: number[];
}

const buckets = new Map<string, RateLimitBucket>();

export interface RateLimitDecision {
  allowed: boolean;
  retryAfterSeconds: number;
  remaining: number;
}

/**
 * Simple sliding-window in-memory rate limiter for protecting expensive
 * server-side AI extraction endpoints from rapid accidental/abusive bursts.
 */
export function checkRateLimit(
  key: string,
  options: { maxRequests?: number; windowMs?: number; nowMs?: number } = {},
): RateLimitDecision {
  const maxRequests = options.maxRequests ?? 10;
  const windowMs = options.windowMs ?? 60_000;
  const now = options.nowMs ?? Date.now();
  const cutoff = now - windowMs;

  const existing = buckets.get(key)?.timestamps ?? [];
  const active = existing.filter((ts) => ts > cutoff);

  if (active.length >= maxRequests) {
    const oldest = active[0] ?? now;
    const retryAfterSeconds = Math.max(1, Math.ceil((oldest + windowMs - now) / 1000));
    buckets.set(key, { timestamps: active });
    return {
      allowed: false,
      retryAfterSeconds,
      remaining: 0,
    };
  }

  active.push(now);
  buckets.set(key, { timestamps: active });

  return {
    allowed: true,
    retryAfterSeconds: 0,
    remaining: Math.max(0, maxRequests - active.length),
  };
}

export function resetRateLimitsForTests(): void {
  buckets.clear();
}
