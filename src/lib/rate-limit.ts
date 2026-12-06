import { and, count, gte, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { llmRateLimits } from "@/db/schema";

const HOURLY_LLM_LIMIT = 20;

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
  const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);

  const [row] = await db
    .select({ total: count() })
    .from(llmRateLimits)
    .where(
      and(
        eq(llmRateLimits.userId, userId),
        eq(llmRateLimits.route, route),
        gte(llmRateLimits.createdAt, oneHourAgo)
      )
    );

  const used = Number(row?.total ?? 0);
  if (used >= HOURLY_LLM_LIMIT) {
    return {
      allowed: false,
      limit: HOURLY_LLM_LIMIT,
      used,
      remaining: 0,
    };
  }

  await db.insert(llmRateLimits).values({
    userId,
    route,
  });

  return {
    allowed: true,
    limit: HOURLY_LLM_LIMIT,
    used: used + 1,
    remaining: Math.max(0, HOURLY_LLM_LIMIT - used - 1),
  };
}
