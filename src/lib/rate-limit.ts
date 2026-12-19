import type { MiddlewareHandler } from 'hono';

interface RateLimitBucket {
  timestamps: number[];
  expiresAt: number;
}

const MAX_TRACKED_KEYS = 10_000;
const store = new Map<string, RateLimitBucket>();

function pruneExpiredBuckets(now: number): void {
  if (store.size < 500) {
    return;
  }
  for (const [key, bucket] of store.entries()) {
    if (bucket.expiresAt <= now) {
      store.delete(key);
    }
  }
  if (store.size > MAX_TRACKED_KEYS) {
    const excess = store.size - MAX_TRACKED_KEYS;
    let removed = 0;
    for (const key of store.keys()) {
      store.delete(key);
      removed += 1;
      if (removed >= excess) break;
    }
  }
}

export interface RateLimitResult {
  allowed: boolean;
  limit: number;
  remaining: number;
  resetUnixSeconds: number;
  retryAfterSeconds: number;
}

export function checkRateLimit(
  key: string,
  limit: number,
  windowMs: number
): RateLimitResult {
  const now = Date.now();
  pruneExpiredBuckets(now);

  const windowStart = now - windowMs;
  const existing = store.get(key);
  const recentTimestamps = existing
    ? existing.timestamps.filter((ts) => ts > windowStart)
    : [];

  if (recentTimestamps.length >= limit) {
    const oldestInWindow = recentTimestamps[0] ?? now;
    const resetMs = oldestInWindow + windowMs;
    const retryAfterSeconds = Math.max(1, Math.ceil((resetMs - now) / 1000));
    store.set(key, {
      timestamps: recentTimestamps,
      expiresAt: resetMs,
    });

    return {
      allowed: false,
      limit,
      remaining: 0,
      resetUnixSeconds: Math.ceil(resetMs / 1000),
      retryAfterSeconds,
    };
  }

  recentTimestamps.push(now);
  const resetMs = (recentTimestamps[0] ?? now) + windowMs;
  store.set(key, {
    timestamps: recentTimestamps,
    expiresAt: resetMs,
  });

  return {
    allowed: true,
    limit,
    remaining: Math.max(0, limit - recentTimestamps.length),
    resetUnixSeconds: Math.ceil(resetMs / 1000),
    retryAfterSeconds: 0,
  };
}

export function resetRateLimitKey(key: string): void {
  store.delete(key);
}

export function getClientIpFromHeaders(headers: Headers): string {
  const forwardedFor = headers.get('x-forwarded-for');
  if (forwardedFor) {
    const firstIp = forwardedFor.split(',')[0]?.trim();
    if (firstIp) {
      return firstIp.slice(0, 64);
    }
  }
  const realIp =
    headers.get('x-real-ip') ?? headers.get('cf-connecting-ip') ?? 'local';
  return realIp.trim().slice(0, 64) || 'local';
}

export function rateLimitMiddleware(options: {
  keyPrefix: string;
  limit: number;
  windowMs: number;
  message?: string;
}): MiddlewareHandler {
  const {
    keyPrefix,
    limit,
    windowMs,
    message = 'Too many requests. Please try again shortly.',
  } = options;

  return async (c, next) => {
    const ip = getClientIpFromHeaders(c.req.raw.headers);
    const result = checkRateLimit(`${keyPrefix}:${ip}`, limit, windowMs);

    c.header('X-RateLimit-Limit', String(result.limit));
    c.header('X-RateLimit-Remaining', String(result.remaining));
    c.header('X-RateLimit-Reset', String(result.resetUnixSeconds));

    if (!result.allowed) {
      c.header('Retry-After', String(result.retryAfterSeconds));
      return c.json(
        {
          error: message,
          retryAfterSeconds: result.retryAfterSeconds,
        },
        429
      );
    }

    await next();
  };
}
