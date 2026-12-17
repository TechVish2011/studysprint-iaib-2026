import { getTodayISO } from '../utils/dates.js';
import { getLastSevenDaysSessions, getWeeklyProgress } from './calculations.js';
import { XP_RULES } from './scoring.js';

/**
 * Evaluates weekly challenges strictly from the rolling 7-day session records.
 */
export function evaluateWeeklyChallenges({
  sessions,
  weeklyGoalHours,
  weakestSubject,
  referenceISO = getTodayISO(),
}) {
  const weekSessions = getLastSevenDaysSessions(sessions, referenceISO);
  const weeklyProgress = getWeeklyProgress(sessions, weeklyGoalHours, referenceISO);

  const distinctSubjects = new Set(weekSessions.map((s) => s.subject));
  const distinctDays = new Set(weekSessions.map((s) => s.date));

  const targetWeakSubject = weakestSubject?.hasData ? weakestSubject.subject : null;
  const weakSubjectSessions = targetWeakSubject
    ? weekSessions.filter((s) => s.subject === targetWeakSubject).length
    : 0;

  const definitions = [
    {
      id: 'sprint-five',
      title: 'Sprint Five',
      description: 'Complete 5 study sessions within the rolling 7-day window.',
      current: Math.min(5, weekSessions.length),
      target: 5,
      unit: 'sessions',
      rewardXP: XP_RULES.CHALLENGE_XP,
    },
    {
      id: 'subject-explorer',
      title: 'Balanced Explorer',
      description: 'Study at least 3 different subjects this week.',
      current: Math.min(3, distinctSubjects.size),
      target: 3,
      unit: 'subjects',
      rewardXP: XP_RULES.CHALLENGE_XP,
    },
    {
      id: 'goal-crusher',
      title: 'Weekly Target',
      description: `Reach 100% of your ${weeklyGoalHours}h weekly study goal.`,
      current: Math.min(100, weeklyProgress.progressPercent),
      target: 100,
      unit: '%',
      rewardXP: XP_RULES.CHALLENGE_XP,
    },
    {
      id: 'steady-rhythm',
      title: 'Steady Rhythm',
      description: 'Log study sessions on at least 4 different days this week.',
      current: Math.min(4, distinctDays.size),
      target: 4,
      unit: 'days',
      rewardXP: XP_RULES.CHALLENGE_XP,
    },
    {
      id: 'focus-weakest',
      title: targetWeakSubject ? `Strengthen ${targetWeakSubject}` : 'Confidence Builder',
      description: targetWeakSubject
        ? `Complete a revision session in your weakest subject (${targetWeakSubject}) this week.`
        : 'Log at least 2 sessions with confidence ratings to activate targeted revision.',
      current: targetWeakSubject ? Math.min(1, weakSubjectSessions) : Math.min(2, weekSessions.length),
      target: targetWeakSubject ? 1 : 2,
      unit: 'sessions',
      rewardXP: XP_RULES.CHALLENGE_XP,
    },
  ];

  return definitions.map((ch) => {
    const completed = ch.current >= ch.target;
    const progressPercent = Math.min(100, Math.round((ch.current / ch.target) * 100));
    return {
      ...ch,
      completed,
      progressPercent,
    };
  });
}
