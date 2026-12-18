import { describe, it, expect } from 'vitest'
import { computeStreakUpdate, normalizeStreak, isStreakBroken } from '@/features/retention/services/streakRule'
import type { UserStreak } from '@/features/retention/types'

function streak(overrides: Partial<UserStreak> = {}): UserStreak {
  return {
    user_id: 'user-1',
    streak_type: 'daily',
    current_streak: 3,
    longest_streak: 5,
    freeze_count: 0,
    last_activity_date: '2026-12-17',
    last_activity_at: '2026-12-17T03:00:00Z',
    ...overrides,
  }
}

describe('streak check-in reset when a day is missed', () => {
  it('continues the streak when checked in yesterday', () => {
    const r = computeStreakUpdate(streak(), '2026-12-18')
    expect(r).toEqual({ current_streak: 4, last_activity_date: '2026-12-18', changed: true, brokeStreak: false })
  })

  it('resets to day 1 after missing one day', () => {
    const r = computeStreakUpdate(streak(), '2026-12-19')
    expect(r.current_streak).toBe(1)
    expect(r.brokeStreak).toBe(true)
    expect(r.changed).toBe(true)
  })

  it('resets to day 1 after missing many days', () => {
    const r = computeStreakUpdate(streak({ current_streak: 6 }), '2026-12-25')
    expect(r.current_streak).toBe(1)
    expect(r.brokeStreak).toBe(true)
  })

  it('is idempotent when checking in twice on the same day', () => {
    const r = computeStreakUpdate(streak(), '2026-12-17')
    expect(r).toEqual({ current_streak: 3, last_activity_date: '2026-12-17', changed: false, brokeStreak: false })
  })

  it('starts at day 1 for a first-time user', () => {
    const r = computeStreakUpdate(null, '2026-12-18')
    expect(r).toEqual({ current_streak: 1, last_activity_date: '2026-12-18', changed: true, brokeStreak: false })
  })
})

describe('normalizeStreak for reads', () => {
  const now = new Date('2026-12-18T03:00:00Z') // 10:00 WIB

  it('shows 0 once a full day has been missed', () => {
    expect(normalizeStreak(streak({ last_activity_date: '2026-12-16' }), now).current_streak).toBe(0)
  })

  it('keeps streak alive on the day after check-in', () => {
    expect(normalizeStreak(streak({ last_activity_date: '2026-12-17' }), now).current_streak).toBe(3)
  })

  it('keeps streak on same day', () => {
    expect(normalizeStreak(streak({ last_activity_date: '2026-12-18' }), now).current_streak).toBe(3)
  })

  it('isStreakBroken is false for new users and true for missed day', () => {
    expect(isStreakBroken(null, now)).toBe(false)
    expect(isStreakBroken(streak({ last_activity_date: '2026-12-16' }), now)).toBe(true)
  })
})
