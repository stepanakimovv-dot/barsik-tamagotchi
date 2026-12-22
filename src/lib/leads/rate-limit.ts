/**
 * Простой in-memory rate limiter для публичного /api/leads.
 *
 * Ограничение: 5 заявок в минуту на ключ (IP). Состояние живёт в памяти
 * процесса и не разделяется между serverless-инстансами — для MVP этого
 * достаточно, при росте трафика стоит заменить на Redis/Upstash.
 */
export const RATE_LIMIT_MAX = 5;
export const RATE_LIMIT_WINDOW_MS = 60_000;

export interface RateLimitResult {
  allowed: boolean;
  /** Через сколько секунд можно повторить запрос (0, если запрос разрешён). */
  retryAfterSec: number;
}

const buckets = new Map<string, number[]>();

export function checkRateLimit(key: string, now: number = Date.now()): RateLimitResult {
  const cutoff = now - RATE_LIMIT_WINDOW_MS;
  const recent = (buckets.get(key) ?? []).filter((timestamp) => timestamp > cutoff);

  if (recent.length >= RATE_LIMIT_MAX) {
    const oldest = recent[0];
    const retryAfterSec = Math.max(1, Math.ceil((oldest + RATE_LIMIT_WINDOW_MS - now) / 1000));
    buckets.set(key, recent);
    return { allowed: false, retryAfterSec };
  }

  recent.push(now);
  buckets.set(key, recent);

  // Периодически чистим пустые/устаревшие bucket'ы, чтобы Map не рос бесконечно.
  if (buckets.size > 5000) {
    for (const [bucketKey, timestamps] of Array.from(buckets.entries())) {
      if (timestamps.every((timestamp: number) => timestamp <= cutoff)) {
        buckets.delete(bucketKey);
      }
    }
  }

  return { allowed: true, retryAfterSec: 0 };
}
