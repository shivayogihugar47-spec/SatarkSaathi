import { and, count, eq, gte, lt, sql } from "drizzle-orm";
import { getDb } from "@/db";
import { llmRateLimits } from "@/db/schema";

const HOURLY_LLM_LIMIT = 20;
const WINDOW_MS = 60 * 60 * 1000;

export interface RateLimitStatus {
  allowed: boolean;
  limit: number;
  used: number;
  remaining: number;
}

export async function checkAndConsumeLlmRateLimit(
  userId: string,
  route: string
): Promise<RateLimitStatus> {
  const db = getDb();
  const windowStart = new Date(Date.now() - WINDOW_MS);
  const cutoff = windowStart.toISOString();

  // Keep the table bounded by dropping this user+route's expired rows.
  await db
    .delete(llmRateLimits)
    .where(
      and(
        eq(llmRateLimits.userId, userId),
        eq(llmRateLimits.route, route),
        lt(llmRateLimits.createdAt, windowStart)
      )
    );

  // Consume a slot atomically: the INSERT only fires while this user+route is
  // still under the hourly limit. A transaction-scoped advisory lock serializes
  // concurrent requests so the count cannot be raced.
  const insertResult = await db.execute(sql`
    INSERT INTO ${llmRateLimits} ("user_id", "route")
    SELECT ${userId}, ${route}
    FROM (SELECT pg_advisory_xact_lock(hashtext(${userId}), hashtext(${route}))) AS lock
    WHERE (
      SELECT count(*) FROM ${llmRateLimits}
      WHERE "user_id" = ${userId}
        AND "route" = ${route}
        AND "created_at" >= ${cutoff}::timestamp
    ) < ${HOURLY_LLM_LIMIT}
    RETURNING "id"
  `);

  const rows = (insertResult as { rows?: unknown[] }).rows ?? [];
  const allowed = rows.length > 0;

  const [usage] = await db
    .select({ total: count() })
    .from(llmRateLimits)
    .where(
      and(
        eq(llmRateLimits.userId, userId),
        eq(llmRateLimits.route, route),
        gte(llmRateLimits.createdAt, windowStart)
      )
    );

  const used = Number(usage?.total ?? 0);

  return {
    allowed,
    limit: HOURLY_LLM_LIMIT,
    used,
    remaining: Math.max(0, HOURLY_LLM_LIMIT - used),
  };
}
