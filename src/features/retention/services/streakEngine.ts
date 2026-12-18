import { getStreak, upsertStreak } from "../repositories/streakRepository";
import type { UserStreak } from "../types";
import { wibDateKey } from "@/lib/wibDate";
import { computeStreakUpdate } from "./streakRule";

export { normalizeStreak, isStreakBroken } from "./streakRule";

/**
 * Records a daily check-in and updates the streak.
 * One check-in counts per WIB calendar day. Missing a day breaks the streak:
 * the next check-in after a missed day starts again at day 1.
 */
export async function recordDailyActivity(userId: string): Promise<UserStreak | null> {
  const today = wibDateKey();
  const existing = await getStreak(userId, "daily");
  const update = computeStreakUpdate(existing, today);

  if (!update.changed) {
    return existing;
  }

  const longest = Math.max(existing?.longest_streak ?? 0, update.current_streak);

  return upsertStreak(userId, "daily", {
    current_streak: update.current_streak,
    longest_streak: longest,
    last_activity_date: today,
    last_activity_at: new Date().toISOString(),
  });
}
