import { getTodayISO } from '../utils/dates.js';
import { formatDuration, getSubjectBreakdown, getWeeklyProgress } from './calculations.js';

export const NEGLECTED_THRESHOLD_DAYS = 3;

/**
 * Computes dynamic, date-aware smart alerts from actual stored sessions and settings.
 */
export function generateSmartAlerts(sessions, settings, referenceISO = getTodayISO()) {
  const alerts = [];
  const breakdown = getSubjectBreakdown(sessions, settings.subjects, referenceISO);
  const weekly = getWeeklyProgress(sessions, settings.weeklyGoalHours, referenceISO);

  // Alert 1: Neglected subjects (based on real date differences)
  const neglectedStudied = breakdown
    .filter(
      (item) =>
        item.lastStudiedDate !== null &&
        item.daysSinceLastStudied >= NEGLECTED_THRESHOLD_DAYS
    )
    .sort((a, b) => b.daysSinceLastStudied - a.daysSinceLastStudied);

  if (neglectedStudied.length > 0) {
    neglectedStudied.forEach((item) => {
      const dayLabel = item.daysSinceLastStudied === 1 ? 'day' : 'days';
      alerts.push({
        id: `neglected-${item.subject}`,
        type: 'neglected',
        severity: item.daysSinceLastStudied >= 5 ? 'danger' : 'warning',
        title: `${item.subject} needs attention`,
        message: `You haven't studied ${item.subject} for ${item.daysSinceLastStudied} ${dayLabel}.`,
        subject: item.subject,
        daysSince: item.daysSinceLastStudied,
      });
    });
  } else {
    const coreUnstudied = breakdown.filter(
      (item) =>
        item.sessionCount === 0 &&
        item.subject !== 'Other' &&
        settings.subjects.includes(item.subject)
    );

    if (sessions.length === 0) {
      alerts.push({
        id: 'neglected-empty-history',
        type: 'neglected',
        severity: 'info',
        title: 'No study history yet',
        message:
          'Log your first study session to unlock neglected-subject date tracking across your subjects.',
        subject: null,
        daysSince: null,
      });
    } else if (coreUnstudied.length > 0) {
      const previewList = coreUnstudied.slice(0, 2).map((item) => item.subject).join(' and ');
      alerts.push({
        id: 'neglected-unstudied',
        type: 'neglected',
        severity: 'info',
        title: 'Subjects with no recorded sessions',
        message: `No sessions logged yet for ${previewList}. Add a session when you start studying them.`,
        subject: coreUnstudied[0].subject,
        daysSince: null,
      });
    }
  }

  // Alert 2: Weekly target remaining time
  if (weekly.remainingMinutes > 0) {
    const remainingText = formatDuration(weekly.remainingMinutes, { longHours: true });
    alerts.push({
      id: 'weekly-target-remaining',
      type: 'weekly_goal',
      severity: weekly.progressPercent >= 70 ? 'info' : 'warning',
      title: 'Weekly study target',
      message: `You're ${remainingText} short of this week's ${weekly.targetHours}h target.`,
      remainingMinutes: weekly.remainingMinutes,
    });
  } else if (weekly.targetMinutes > 0) {
    alerts.push({
      id: 'weekly-target-met',
      type: 'weekly_goal',
      severity: 'success',
      title: 'Weekly study target reached',
      message: `Great consistency! You've logged ${formatDuration(weekly.totalMinutes)} in the last 7 days against your ${weekly.targetHours}h goal.`,
      remainingMinutes: 0,
    });
  }

  // Alert 3: Low-confidence revision reminder (when recorded data indicates <= 2.5 avg)
  const lowConfidenceSubjects = breakdown
    .filter((item) => item.averageConfidence !== null && item.averageConfidence <= 2.5)
    .sort((a, b) => a.averageConfidence - b.averageConfidence);

  if (lowConfidenceSubjects.length > 0) {
    const topLow = lowConfidenceSubjects[0];
    alerts.push({
      id: `low-confidence-${topLow.subject}`,
      type: 'confidence',
      severity: 'warning',
      title: 'Low confidence detected',
      message: `${topLow.subject} averages ${topLow.averageConfidence.toFixed(1)}/5 confidence — schedule a focused revision session.`,
      subject: topLow.subject,
    });
  }

  return alerts;
}
