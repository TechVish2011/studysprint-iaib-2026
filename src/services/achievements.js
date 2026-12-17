import { getTodayISO } from '../utils/dates.js';
import { getLastSevenDaysSessions, getWeeklyProgress } from './calculations.js';
import { calculateWeekOverWeek } from './intelligence.js';

/**
 * Evaluates unlocked and locked achievements strictly from stored sessions & challenges.
 */
export function evaluateAchievements({
  sessions,
  weeklyGoalHours,
  completedChallengesCount,
  referenceISO = getTodayISO(),
}) {
  const weekSessions = getLastSevenDaysSessions(sessions, referenceISO);
  const weeklyProgress = getWeeklyProgress(sessions, weeklyGoalHours, referenceISO);
  const weekOverWeek = calculateWeekOverWeek(sessions, referenceISO);

  const distinctDaysWeek = new Set(weekSessions.map((s) => s.date)).size;
  const distinctSubjectsAll = new Set(sessions.map((s) => s.subject)).size;
  const longestSessionMinutes = sessions.reduce((max, s) => Math.max(max, s.minutes), 0);

  const defs = [
    {
      id: 'first-step',
      title: 'First Step',
      description: 'Log your very first study session.',
      xpReward: 25,
      current: Math.min(1, sessions.length),
      target: 1,
      unit: 'session',
    },
    {
      id: 'consistent-learner',
      title: 'Consistent Learner',
      description: 'Study on at least 4 distinct days in a 7-day window.',
      xpReward: 50,
      current: Math.min(4, distinctDaysWeek),
      target: 4,
      unit: 'days',
    },
    {
      id: 'goal-crusher',
      title: 'Goal Crusher',
      description: 'Reach 100% of your weekly study-hours target.',
      xpReward: 75,
      current: Math.min(100, weeklyProgress.progressPercent),
      target: 100,
      unit: '%',
    },
    {
      id: 'subject-explorer',
      title: 'Subject Explorer',
      description: 'Record study sessions across 4 or more subjects.',
      xpReward: 50,
      current: Math.min(4, distinctSubjectsAll),
      target: 4,
      unit: 'subjects',
    },
    {
      id: 'deep-focus',
      title: 'Deep Focus Block',
      description: 'Complete a single focused session of 60 minutes or more.',
      xpReward: 30,
      current: Math.min(60, longestSessionMinutes),
      target: 60,
      unit: 'min',
    },
    {
      id: 'challenge-champion',
      title: 'Challenge Champion',
      description: 'Complete at least 3 weekly challenges.',
      xpReward: 75,
      current: Math.min(3, completedChallengesCount),
      target: 3,
      unit: 'challenges',
    },
    {
      id: 'comeback-learner',
      title: 'Comeback Momentum',
      description: 'Increase your 7-day study time compared to the previous 7 days.',
      xpReward: 60,
      current: weekOverWeek.hasPriorData && weekOverWeek.deltaMinutes > 0 ? 1 : 0,
      target: 1,
      unit: 'milestone',
    },
  ];

  return defs.map((item) => {
    const unlocked = item.current >= item.target;
    const progressPercent = Math.min(100, Math.round((item.current / item.target) * 100));
    return {
      ...item,
      unlocked,
      progressPercent,
    };
  });
}
