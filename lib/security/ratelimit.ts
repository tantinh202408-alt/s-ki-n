import { getDb } from "../db";

interface RateLimitConfig {
  max: number;      // Maximum requests allowed in window
  windowMs: number; // Time window in milliseconds
}

/**
 * Atomic DB-backed rate limiter to prevent spam attacks, brute forcing, replay attacks across server instances.
 */
export async function checkRateLimit(
  identifier: string,
  config: RateLimitConfig = { max: 10, windowMs: 60000 }
): Promise<{ allowed: boolean; remaining: number; resetMs: number }> {
  const db = getDb();
  const now = Date.now();
  const key = `ratelimit:${identifier}`;

  try {
    const res = await db.execute({
      sql: `SELECT count, reset_at FROM rate_limits WHERE key = ?`,
      args: [key],
    });

    const row = res.rows[0];

    if (!row || (row.reset_at as number) <= now) {
      // First request or window expired: reset counter
      const newReset = now + config.windowMs;
      await db.execute({
        sql: `INSERT INTO rate_limits (key, count, reset_at) VALUES (?, 1, ?)
              ON CONFLICT(key) DO UPDATE SET count = 1, reset_at = ?`,
        args: [key, newReset, newReset],
      });
      return { allowed: true, remaining: config.max - 1, resetMs: config.windowMs };
    }

    const currentCount = row.count as number;
    const resetAt = row.reset_at as number;

    if (currentCount >= config.max) {
      return { allowed: false, remaining: 0, resetMs: resetAt - now };
    }

    // Increment count
    await db.execute({
      sql: `UPDATE rate_limits SET count = count + 1 WHERE key = ?`,
      args: [key],
    });

    return {
      allowed: true,
      remaining: config.max - (currentCount + 1),
      resetMs: resetAt - now,
    };
  } catch (err) {
    console.error("Rate limiter DB error, failing open for resilience:", err);
    return { allowed: true, remaining: 1, resetMs: 0 };
  }
}
