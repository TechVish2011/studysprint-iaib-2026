import { addDaysISO, getTodayISO } from '../utils/dates.js';
import { getLastSevenDaysSessions } from './calculations.js';

export const XP_RULES = {
  SESSION_XP: 20,
  MAX_REWARDED_SESSIONS_PER_DAY: 4,
  DAILY_GOAL_MINUTES_MIN: 45,
  DAILY_GOAL_BONUS_XP: 30,
  CHALLENGE_XP: 100,
  SUBJECT_MILESTONE_XP: 50,
  CONSISTENCY_BONUS_XP: 40,
};

export const LEAGUES = [
  { id: 'bronze', name: 'Bronze', minXP: 0, color: '#b45309', bg: '#fef3c7', border: '#fcd34d' },
  { id: 'silver', name: 'Silver', minXP: 250, color: '#475569', bg: '#f1f5f9', border: '#cbd5e1' },
  { id: 'gold', name: 'Gold', minXP: 600, color: '#a16207', bg: '#fef9c3', border: '#fde047' },
  { id: 'platinum', name: 'Platinum', minXP: 1100, color: '#0e7490', bg: '#ecfeff', border: '#a5f3fc' },
  { id: 'diamond', name: 'Diamond', minXP: 1800, color: '#4338ca', bg: '#eef2ff', border: '#c7d2fe' },
  { id: 'master', name: 'Master', minXP: 2700, color: '#7e22ce', bg: '#faf5ff', border: '#e9d5ff' },
];

/**
 * Determines current league and progress toward the next league from XP.
 */
export function getLeagueProgress(xp) {
  const safeXP = Math.max(0, Math.round(xp || 0));
  let currentIndex = 0;
  for (let i = 0; i < LEAGUES.length; i += 1) {
    if (safeXP >= LEAGUES[i].minXP) {
      currentIndex = i;
    }
  }
  const current = LEAGUES[currentIndex];
  const next = currentIndex < LEAGUES.length - 1 ? LEAGUES[currentIndex + 1] : null;

  if (!next) {
    return {
      current,
      next: null,
      xpToNext: 0,
      progressPercent: 100,
    };
  }

  const span = next.minXP - current.minXP;
  const gained = safeXP - current.minXP;
  return {
    current,
    next,
    xpToNext: Math.max(0, next.minXP - safeXP),
    progressPercent: Math.min(100, Math.max(0, Math.round((gained / span) * 100))),
  };
}

/**
 * Computes capped session XP and daily-goal XP for any array of sessions.
 * Caps daily rewarded sessions to prevent unhealthy study marathons or spam entries.
 */
function computeSessionAndDailyXP(sessions, weeklyGoalHours) {
  const byDate = new Map();
  for (const session of sessions) {
    if (!byDate.has(session.date)) {
      byDate.set(session.date, []);
    }
    byDate.get(session.date).push(session);
  }

  const dailyTargetMinutes = Math.max(
    XP_RULES.DAILY_GOAL_MINUTES_MIN,
    Math.round(((weeklyGoalHours || 14) * 60) / 7)
  );

  let sessionXP = 0;
  let dailyGoalXP = 0;
  let rewardedSessions = 0;
  let cappedSessions = 0;
  let dailyGoalsMet = 0;

  for (const daySessions of byDate.values()) {
    const validForReward = daySessions.length;
    const rewardedCount = Math.min(validForReward, XP_RULES.MAX_REWARDED_SESSIONS_PER_DAY);
    rewardedSessions += rewardedCount;
    cappedSessions += Math.max(0, validForReward - rewardedCount);
    sessionXP += rewardedCount * XP_RULES.SESSION_XP;

    const totalMinutes = daySessions.reduce((sum, s) => sum + s.minutes, 0);
    if (totalMinutes >= dailyTargetMinutes) {
      dailyGoalsMet += 1;
      dailyGoalXP += XP_RULES.DAILY_GOAL_BONUS_XP;
    }
  }

  return {
    sessionXP,
    dailyGoalXP,
    rewardedSessions,
    cappedSessions,
    dailyGoalsMet,
    dailyTargetMinutes,
    activeDays: byDate.size,
  };
}

/**
 * Computes fair, capped, transparent weekly and all-time XP scores from source records.
 */
export function calculateSprintScores({
  sessions,
  weeklyGoalHours,
  completedChallengesCount = 0,
  unlockedAchievementXP = 0,
  referenceISO = getTodayISO(),
}) {
  const weekSessions = getLastSevenDaysSessions(sessions, referenceISO);
  const weekCore = computeSessionAndDailyXP(weekSessions, weeklyGoalHours);
  const allCore = computeSessionAndDailyXP(sessions, weeklyGoalHours);

  // Subject milestones (all-time): 3+ sessions and 120+ minutes in a subject
  const subjectTotals = new Map();
  for (const s of sessions) {
    const prev = subjectTotals.get(s.subject) || { count: 0, minutes: 0 };
    subjectTotals.set(s.subject, {
      count: prev.count + 1,
      minutes: prev.minutes + s.minutes,
    });
  }
  const milestoneSubjects = Array.from(subjectTotals.entries())
    .filter(([, stats]) => stats.count >= 3 && stats.minutes >= 120)
    .map(([subject]) => subject);
  const milestoneXP = milestoneSubjects.length * XP_RULES.SUBJECT_MILESTONE_XP;

  // Consistency bonus for 4+ active days in rolling 7-day window
  const consistencyBonusXP = weekCore.activeDays >= 4 ? XP_RULES.CONSISTENCY_BONUS_XP : 0;
  const challengeXP = completedChallengesCount * XP_RULES.CHALLENGE_XP;

  const weeklyXP =
    weekCore.sessionXP +
    weekCore.dailyGoalXP +
    challengeXP +
    consistencyBonusXP;

  const allTimeXP =
    allCore.sessionXP +
    allCore.dailyGoalXP +
    challengeXP +
    consistencyBonusXP +
    milestoneXP +
    unlockedAchievementXP;

  const breakdown = [
    {
      label: 'Study Sessions (20 XP, max 4/day)',
      weekly: weekCore.sessionXP,
      allTime: allCore.sessionXP,
      detail: `${weekCore.rewardedSessions} rewarded this week${
        weekCore.cappedSessions > 0 ? ` (${weekCore.cappedSessions} over daily cap)` : ''
      }`,
    },
    {
      label: `Daily Goal Bonus (30 XP for ${weekCore.dailyTargetMinutes}m+/day)`,
      weekly: weekCore.dailyGoalXP,
      allTime: allCore.dailyGoalXP,
      detail: `${weekCore.dailyGoalsMet} daily goals met this week`,
    },
    {
      label: 'Weekly Challenges (100 XP each)',
      weekly: challengeXP,
      allTime: challengeXP,
      detail: `${completedChallengesCount} completed this week`,
    },
    {
      label: 'Weekly Consistency (4+ active days)',
      weekly: consistencyBonusXP,
      allTime: consistencyBonusXP,
      detail: `${weekCore.activeDays}/4 active days in last 7 days`,
    },
    {
      label: 'Subject Milestones (3+ sessions & 2h+)',
      weekly: 0,
      allTime: milestoneXP,
      detail: `${milestoneSubjects.length} subject milestones unlocked`,
    },
    {
      label: 'Achievement Bonuses',
      weekly: 0,
      allTime: unlockedAchievementXP,
      detail: 'Earned from verified learning milestones',
    },
  ];

  // Calculate previous 7-day XP for context
  const priorStart = addDaysISO(referenceISO, -13);
  const priorEnd = addDaysISO(referenceISO, -7);
  const priorSessions = sessions.filter((s) => s.date >= priorStart && s.date <= priorEnd);
  const priorCore = computeSessionAndDailyXP(priorSessions, weeklyGoalHours);

  return {
    weeklyXP,
    allTimeXP,
    priorWeekCoreXP: priorCore.sessionXP + priorCore.dailyGoalXP,
    league: getLeagueProgress(allTimeXP),
    weeklyLeague: getLeagueProgress(weeklyXP),
    milestoneSubjects,
    dailyTargetMinutes: weekCore.dailyTargetMinutes,
    activeDaysThisWeek: weekCore.activeDays,
    breakdown,
  };
}
