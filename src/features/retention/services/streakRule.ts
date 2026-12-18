import type { UserStreak } from "../types";
import { wibDateKey, wibDaysBetween } from "@/lib/wibDate";

/**
 * A streak stays alive on the day it was recorded and the following day.
 * Once a full day is missed, it is broken: current_streak becomes 0 until the
 * next check-in starts again at day 1.
 */
export function normalizeStreak(streak: UserStreak, now: Date = new Date()): UserStreak {
  const last = streak.last_activity_date ? streak.last_activity_date.slice(0, 10) : null;
  if (!last) return { ...streak, current_streak: 0 };

  const gap = wibDaysBetween(last, wibDateKey(now));
  if (gap > 1) return { ...streak, current_streak: 0 };

  return streak;
}

export function isStreakBroken(streak: Pick<UserStreak, "last_activity_date"> | null, now: Date = new Date()): boolean {
  const last = streak?.last_activity_date ? streak.last_activity_date.slice(0, 10) : null;
  if (!last) return false;
  return wibDaysBetween(last, wibDateKey(now)) > 1;
}

export interface StreakUpdate {
  current_streak: number;
  last_activity_date: string;
  changed: boolean;
  brokeStreak: boolean;
}

/**
 * Next streak value for a check-in on `today` (WIB date key).
 * Same day is a no-op; yesterday continues; any missed day resets to day 1.
 */
export function computeStreakUpdate(
  existing: Pick<UserStreak, "current_streak" | "last_activity_date"> | null,
  today: string,
): StreakUpdate {
  if (!existing) {
    return { current_streak: 1, last_activity_date: today, changed: true, brokeStreak: false };
  }

  const last = existing.last_activity_date ? existing.last_activity_date.slice(0, 10) : null;
  if (last === today) {
    return { current_streak: existing.current_streak, last_activity_date: today, changed: false, brokeStreak: false };
  }

  const gap = last ? wibDaysBetween(last, today) : 999;
  if (gap === 1) {
    return { current_streak: existing.current_streak + 1, last_activity_date: today, changed: true, brokeStreak: false };
  }

  return {
    current_streak: 1,
    last_activity_date: today,
    changed: true,
    brokeStreak: existing.current_streak > 0,
  };
}
