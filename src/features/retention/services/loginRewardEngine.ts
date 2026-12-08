import {
  getLoginRewardForDate,
  recordLoginReward,
} from "../repositories/loginRewardRepository";
import { recordDailyActivity } from "./streakEngine";
import { grantReward } from "@/core/reward-engine";
import { track } from "@/core/action-engine/engine";

const STREAK_7_REWARDS = [10, 15, 20, 25, 30, 40, 60] as const;

export async function loginRewardForStreak(_userId: string, streakDay: number): Promise<number> {
  const safeDay = Math.max(1, streakDay);
  const index = (safeDay - 1) % STREAK_7_REWARDS.length;
  return STREAK_7_REWARDS[index];
}

export async function processDailyLoginReward(userId: string): Promise<void> {
  const today = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
  }).format(new Date());

  const existing = await getLoginRewardForDate(userId, today);
  if (existing) return;

  const streak = await recordDailyActivity(userId);
  const streakDay = streak?.current_streak ?? 1;
  const reward = await loginRewardForStreak(userId, streakDay);

  await recordLoginReward(userId, {
    reward_date: today,
    streak_day: streakDay,
    reward_vxp: reward,
  });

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
