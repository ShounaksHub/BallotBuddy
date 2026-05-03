/**
 * In-memory rate limiter for Next.js API routes.
 *
 * Limits each IP to `limit` requests per `windowMs` milliseconds.
 * Stale entries are pruned on every check to prevent unbounded memory growth.
 *
 * NOTE: Works on a single process only. For multi-instance / serverless
 * production deployments, swap this for an Upstash Redis or Vercel KV store.
 */

interface RateLimitEntry {
  count: number;
  lastReset: number;
}

const store = new Map<string, RateLimitEntry>();

/** Remove entries that haven't been touched in more than `windowMs` ms. */
function pruneStale(windowMs: number): void {
  const now = Date.now();
  for (const [key, entry] of store.entries()) {
    if (now - entry.lastReset > windowMs) {
      store.delete(key);
    }
  }
}

/**
 * Check whether the given identifier (IP address or similar) is within
 * the allowed rate limit.
 *
 * @param identifier - usually the client IP
 * @param limit      - max number of requests allowed per window
 * @param windowMs   - rolling window size in milliseconds
 * @returns `{ success: true }` when the request is allowed,
 *          `{ success: false, retryAfterMs: number }` when rate-limited
 */
export function checkRateLimit(
  identifier: string,
  limit = 20,
  windowMs = 60_000
): { success: boolean; retryAfterMs?: number } {
  // Prune stale entries periodically (every ~50 checks on average)
  if (Math.random() < 0.02) {
    pruneStale(windowMs);
  }

  const now = Date.now();
  const entry = store.get(identifier) ?? { count: 0, lastReset: now };

  if (now - entry.lastReset > windowMs) {
    entry.count = 0;
    entry.lastReset = now;
  }

  if (entry.count >= limit) {
    const retryAfterMs = windowMs - (now - entry.lastReset);
    store.set(identifier, entry);
    return { success: false, retryAfterMs };
  }

  entry.count += 1;
  store.set(identifier, entry);
  return { success: true };
}
