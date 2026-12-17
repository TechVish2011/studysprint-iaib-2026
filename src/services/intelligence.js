import { addDaysISO, getTodayISO } from '../utils/dates.js';
import { getSubjectBreakdown, getWeeklyProgress, minutesToHours } from './calculations.js';

/**
 * Compares the current 7-day rolling window against the preceding 7-day window.
 */
export function calculateWeekOverWeek(sessions, referenceISO = getTodayISO()) {
  const currentStart = addDaysISO(referenceISO, -6);
  const priorStart = addDaysISO(referenceISO, -13);
  const priorEnd = addDaysISO(referenceISO, -7);

  const currentMinutes = sessions
    .filter((s) => s.date >= currentStart && s.date <= referenceISO)
    .reduce((sum, s) => sum + s.minutes, 0);

  const priorSessions = sessions.filter((s) => s.date >= priorStart && s.date <= priorEnd);
  const priorMinutes = priorSessions.reduce((sum, s) => sum + s.minutes, 0);
  const hasPriorData = priorSessions.length > 0;
  const deltaMinutes = currentMinutes - priorMinutes;
  const deltaPercent =
    priorMinutes > 0 ? Math.round((deltaMinutes / priorMinutes) * 100) : null;

  return {
    hasPriorData,
    currentMinutes,
    priorMinutes,
    deltaMinutes,
    deltaPercent,
  };
}

/**
 * Computes current active study streak and longest historical streak (in local calendar days).
 */
export function calculateStudyStreaks(sessions, referenceISO = getTodayISO()) {
  const uniqueDates = Array.from(new Set(sessions.map((s) => s.date))).sort();
  if (uniqueDates.length === 0) {
    return { currentStreak: 0, longestStreak: 0, studiedToday: false };
  }

  const dateSet = new Set(uniqueDates);
  const studiedToday = dateSet.has(referenceISO);
  const yesterdayISO = addDaysISO(referenceISO, -1);

  let currentStreak = 0;
  let cursor = studiedToday ? referenceISO : dateSet.has(yesterdayISO) ? yesterdayISO : null;
  while (cursor && dateSet.has(cursor)) {
    currentStreak += 1;
    cursor = addDaysISO(cursor, -1);
  }

  let longestStreak = 0;
  let run = 0;
  let prev = null;
  for (const d of uniqueDates) {
    if (prev && addDaysISO(prev, 1) === d) {
      run += 1;
    } else {
      run = 1;
    }
    if (run > longestStreak) longestStreak = run;
    prev = d;
  }

  return {
    currentStreak,
    longestStreak,
    studiedToday,
  };
}

/**
 * Generates an achievable, healthy Recovery Mode plan when a student is behind their weekly goal.
 */
export function generateRecoveryPlan(sessions, settings, referenceISO = getTodayISO()) {
  const weekly = getWeeklyProgress(sessions, settings.weeklyGoalHours, referenceISO);
  const breakdown = getSubjectBreakdown(sessions, settings.subjects, referenceISO);

  if (weekly.remainingMinutes <= 0) {
    return {
      needsRecovery: false,
      remainingMinutes: 0,
      dailyMinutesNeeded: 0,
      isHealthyPace: true,
      suggestedDays: 0,
      recommendations: [],
    };
  }

  // Spread across up to 4 manageable recovery days, capped at 120 min/day for healthy study habits
  const healthyDailyCap = 120;
  const minDaysNeeded = Math.max(1, Math.ceil(weekly.remainingMinutes / healthyDailyCap));
  const suggestedDays = Math.min(7, Math.max(3, minDaysNeeded));
  const dailyMinutesNeeded = Math.ceil(weekly.remainingMinutes / suggestedDays);
  const isHealthyPace = dailyMinutesNeeded <= healthyDailyCap;

  const prioritizedSubjects = breakdown
    .filter((item) => item.subject !== 'Other')
    .sort((a, b) => {
      const aNeglect = a.daysSinceLastStudied ?? 7;
      const bNeglect = b.daysSinceLastStudied ?? 7;
      const aConf = a.averageConfidence ?? 2.5;
      const bConf = b.averageConfidence ?? 2.5;
      return bNeglect * 1.1 + (5 - bConf) * 2 - (aNeglect * 1.1 + (5 - aConf) * 2);
    })
    .slice(0, 3);

  const perSubjectMinutes = Math.min(
    90,
    Math.max(25, Math.round(dailyMinutesNeeded / Math.max(1, prioritizedSubjects.length)) * 1)
  );

  const recommendations = prioritizedSubjects.map((item) => ({
    subject: item.subject,
    suggestedMinutesPerBlock: Math.round(perSubjectMinutes / 5) * 5,
    reason:
      item.sessionCount === 0
        ? 'No recorded sessions yet'
        : item.averageConfidence !== null && item.averageConfidence <= 3
          ? `Low confidence (${item.averageConfidence.toFixed(1)}/5)`
          : `Last studied ${item.daysSinceLastStudied}d ago`,
  }));

  return {
    needsRecovery: true,
    remainingMinutes: weekly.remainingMinutes,
    dailyMinutesNeeded,
    suggestedDays,
    isHealthyPace,
    healthyDailyCap,
    recommendations,
  };
}

/**
 * Pure mathematical What-If Simulator comparing current 7-day data with a hypothetical addition.
 */
export function runWhatIfSimulation({
  sessions,
  settings,
  scenarioSubject,
  dailyMinutes,
  daysPerWeek,
  referenceISO = getTodayISO(),
}) {
  const weekly = getWeeklyProgress(sessions, settings.weeklyGoalHours, referenceISO);
  const breakdown = getSubjectBreakdown(sessions, settings.subjects, referenceISO);

  const addedMinutes = Math.max(0, Math.round((dailyMinutes || 0) * (daysPerWeek || 0)));
  const projectedTotalMinutes = weekly.totalMinutes + addedMinutes;
  const projectedProgressPercent =
    weekly.targetMinutes > 0
      ? Math.min(100, Math.round((projectedTotalMinutes / weekly.targetMinutes) * 100))
      : 0;
  const projectedRemainingMinutes = Math.max(0, weekly.targetMinutes - projectedTotalMinutes);

  const subjectChart = breakdown
    .map((item) => {
      const bonus = item.subject === scenarioSubject ? addedMinutes : 0;
      return {
        subject: item.subject,
        currentMinutes: item.weekMinutes,
        projectedMinutes: item.weekMinutes + bonus,
      };
    })
    .filter((item) => item.projectedMinutes > 0)
    .sort((a, b) => b.projectedMinutes - a.projectedMinutes);

  return {
    currentMinutes: weekly.totalMinutes,
    currentHours: weekly.totalHours,
    currentProgressPercent: weekly.progressPercent,
    addedMinutes,
    addedHours: minutesToHours(addedMinutes),
    projectedTotalMinutes,
    projectedTotalHours: minutesToHours(projectedTotalMinutes),
    projectedProgressPercent,
    projectedRemainingMinutes,
    willMeetGoal: weekly.targetMinutes > 0 && projectedTotalMinutes >= weekly.targetMinutes,
    subjectChart,
  };
}
