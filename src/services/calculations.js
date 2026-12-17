import {
  daysBetweenISO,
  formatShortAxisDate,
  getLastNDaysDates,
  getLastSevenDaysWindow,
  getTodayISO,
} from '../utils/dates.js';

/**
 * Sorts study sessions newest-first by study date, then createdAt timestamp.
 */
export function sortSessionsNewestFirst(sessions) {
  return [...sessions].sort((a, b) => {
    if (b.date !== a.date) {
      return b.date.localeCompare(a.date);
    }
    if (b.createdAt !== a.createdAt) {
      return (b.createdAt || '').localeCompare(a.createdAt || '');
    }
    return b.id.localeCompare(a.id);
  });
}

/**
 * Formats minutes into readable durations (e.g. "7h", "2h 30m", "45m").
 */
export function formatDuration(totalMinutes, { longHours = false } = {}) {
  const safeMinutes = Math.max(0, Math.round(totalMinutes || 0));
  const hours = Math.floor(safeMinutes / 60);
  const mins = safeMinutes % 60;

  if (hours === 0) {
    return `${mins}m`;
  }
  if (mins === 0) {
    if (longHours) {
      return `${hours} ${hours === 1 ? 'hour' : 'hours'}`;
    }
    return `${hours}h`;
  }
  return `${hours}h ${mins}m`;
}

/**
 * Converts minutes to decimal hours rounded to 1 decimal place.
 */
export function minutesToHours(minutes) {
  return Math.round(((minutes || 0) / 60) * 10) / 10;
}

/**
 * Filters sessions strictly within the IAIB 7-day rolling window (today and preceding 6 days).
 */
export function getLastSevenDaysSessions(sessions, referenceISO = getTodayISO()) {
  const { startISO, endISO } = getLastSevenDaysWindow(referenceISO);
  return sessions.filter((session) => session.date >= startISO && session.date <= endISO);
}

/**
 * Computes weekly goal metrics for the rolling 7-day window.
 */
export function getWeeklyProgress(sessions, weeklyGoalHours, referenceISO = getTodayISO()) {
  const weekSessions = getLastSevenDaysSessions(sessions, referenceISO);
  const totalMinutes = weekSessions.reduce((sum, s) => sum + s.minutes, 0);
  const targetMinutes = Math.round((weeklyGoalHours || 0) * 60);
  const remainingMinutes = Math.max(0, targetMinutes - totalMinutes);
  const progressPercent =
    targetMinutes > 0 ? Math.min(100, Math.round((totalMinutes / targetMinutes) * 100)) : 0;

  return {
    totalMinutes,
    totalHours: minutesToHours(totalMinutes),
    targetMinutes,
    targetHours: weeklyGoalHours,
    remainingMinutes,
    remainingHours: minutesToHours(remainingMinutes),
    progressPercent,
    sessionsCount: weekSessions.length,
    isGoalMet: targetMinutes > 0 && totalMinutes >= targetMinutes,
    window: getLastSevenDaysWindow(referenceISO),
  };
}

/**
 * Aggregates study time, confidence, and recency across configured and recorded subjects.
 */
export function getSubjectBreakdown(sessions, configuredSubjects = [], referenceISO = getTodayISO()) {
  const { startISO, endISO } = getLastSevenDaysWindow(referenceISO);
  const subjectMap = new Map();

  for (const subjectName of configuredSubjects) {
    subjectMap.set(subjectName, {
      subject: subjectName,
      totalMinutes: 0,
      weekMinutes: 0,
      sessionCount: 0,
      weekSessionCount: 0,
      confidenceSum: 0,
      confidenceCount: 0,
      averageConfidence: null,
      lastStudiedDate: null,
      daysSinceLastStudied: null,
    });
  }

  for (const session of sessions) {
    if (!subjectMap.has(session.subject)) {
      subjectMap.set(session.subject, {
        subject: session.subject,
        totalMinutes: 0,
        weekMinutes: 0,
        sessionCount: 0,
        weekSessionCount: 0,
        confidenceSum: 0,
        confidenceCount: 0,
        averageConfidence: null,
        lastStudiedDate: null,
        daysSinceLastStudied: null,
      });
    }

    const entry = subjectMap.get(session.subject);
    entry.totalMinutes += session.minutes;
    entry.sessionCount += 1;

    if (session.date >= startISO && session.date <= endISO) {
      entry.weekMinutes += session.minutes;
      entry.weekSessionCount += 1;
    }

    if (
      typeof session.confidence === 'number' &&
      session.confidence >= 1 &&
      session.confidence <= 5
    ) {
      entry.confidenceSum += session.confidence;
      entry.confidenceCount += 1;
    }

    if (!entry.lastStudiedDate || session.date > entry.lastStudiedDate) {
      entry.lastStudiedDate = session.date;
    }
  }

  return Array.from(subjectMap.values()).map((entry) => ({
    ...entry,
    totalHours: minutesToHours(entry.totalMinutes),
    weekHours: minutesToHours(entry.weekMinutes),
    averageConfidence:
      entry.confidenceCount > 0
        ? Math.round((entry.confidenceSum / entry.confidenceCount) * 100) / 100
        : null,
    daysSinceLastStudied: entry.lastStudiedDate
      ? Math.max(0, daysBetweenISO(entry.lastStudiedDate, referenceISO))
      : null,
  }));
}

/**
 * Determines the weakest subject(s) strictly from available confidence ratings.
 * Handles insufficient data and ties transparently.
 */
export function getWeakestSubject(subjectBreakdown) {
  const ratedSubjects = subjectBreakdown.filter(
    (item) => item.confidenceCount > 0 && item.averageConfidence !== null
  );

  if (ratedSubjects.length === 0) {
    return {
      hasData: false,
      subject: null,
      averageConfidence: null,
      isTie: false,
      tiedSubjects: [],
    };
  }

  const minAvg = Math.min(...ratedSubjects.map((item) => item.averageConfidence));
  const tied = ratedSubjects
    .filter((item) => Math.abs(item.averageConfidence - minAvg) < 0.001)
    .sort((a, b) => a.subject.localeCompare(b.subject));

  return {
    hasData: true,
    subject: tied[0].subject,
    averageConfidence: Math.round(minAvg * 10) / 10,
    isTie: tied.length > 1,
    tiedSubjects: tied.map((item) => item.subject),
  };
}

/**
 * Produces daily study totals for the last N local days (default 7).
 */
export function getDailyTrend(sessions, days = 7, referenceISO = getTodayISO()) {
  const dates = getLastNDaysDates(days, referenceISO);
  const byDate = new Map(
    dates.map((date) => [
      date,
      {
        date,
        label: formatShortAxisDate(date),
        totalMinutes: 0,
        totalHours: 0,
        sessionCount: 0,
      },
    ])
  );

  for (const session of sessions) {
    if (byDate.has(session.date)) {
      const bucket = byDate.get(session.date);
      bucket.totalMinutes += session.minutes;
      bucket.sessionCount += 1;
    }
  }

  return Array.from(byDate.values()).map((bucket) => ({
    ...bucket,
    totalHours: minutesToHours(bucket.totalMinutes),
  }));
}

/**
 * Ranks subjects for the Revision Centre based on low confidence and days since last studied.
 */
export function getRevisionPriorities(subjectBreakdown) {
  return subjectBreakdown
    .filter((item) => item.sessionCount > 0)
    .map((item) => {
      const confidenceGap = item.averageConfidence !== null ? 5 - item.averageConfidence : 2;
      const daysGap = item.daysSinceLastStudied ?? 0;
      const priorityScore = Math.round((confidenceGap * 2.2 + daysGap * 0.9) * 10) / 10;

      let urgency = 'On track';
      if (
        (item.averageConfidence !== null && item.averageConfidence <= 2.5) ||
        daysGap >= 5
      ) {
        urgency = 'High priority';
      } else if (
        (item.averageConfidence !== null && item.averageConfidence < 3.8) ||
        daysGap >= 3
      ) {
        urgency = 'Needs review';
      }

      return {
        ...item,
        priorityScore,
        urgency,
      };
    })
    .sort((a, b) => b.priorityScore - a.priorityScore);
}
