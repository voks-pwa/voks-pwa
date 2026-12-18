import {
  getLoginRewardForDate,
  recordLoginReward,
} from "../repositories/loginRewardRepository";
import { getStreak } from "../repositories/streakRepository";
import { grantReward } from "@/core/reward-engine";
import { track } from "@/core/action-engine/engine";
import { wibDateKey } from "@/lib/wibDate";

const STREAK_7_REWARDS = [10, 15, 20, 25, 30, 40, 60] as const;

export async function loginRewardForStreak(_userId: string, streakDay: number): Promise<number> {
  const safeDay = Math.max(1, streakDay);
  const index = (safeDay - 1) % STREAK_7_REWARDS.length;
  return STREAK_7_REWARDS[index];
}

/**
 * Daily login bonus. The streak itself is advanced only by check-in
 * (recordDailyActivity); a login only reads the current, already-normalized
 * streak so missing a check-in breaks it as expected.
 */
export async function processDailyLoginReward(userId: string): Promise<void> {
  const today = wibDateKey();

  const existing = await getLoginRewardForDate(userId, today);
  if (existing) return;

  const streak = await getStreak(userId, "daily");
  const streakDay = Math.max(1, streak?.current_streak ?? 1);
  const reward = await loginRewardForStreak(userId, streakDay);

  // Reserve today's reward first (unique user_id + reward_date). If another tab
  // already recorded it, recordLoginReward returns null and we do not grant twice.
  const saved = await recordLoginReward(userId, {
    reward_date: today,
    streak_day: streakDay,
    reward_vxp: reward,
  });
  if (!saved) return;

  await grantReward({
    userId,
    source: "login_reward",
    referenceId: `login-${today}`,
    amount: reward,
    reason: `Daily Login Day ${streakDay}`,
  });

  track("REWARD_CLAIM", userId, {
    streak_day: streakDay,
    reward_vxp: reward,
  });
}
