import { formatDuration } from './calculations.js';

function buildLocalFallback({ action, settings, weeklyProgress, weakestSubject, alerts, recoveryPlan, question }) {
  const neglected = alerts
    .filter((a) => a.type === 'neglected' && a.subject)
    .map((a) => a.subject);
  const weak = weakestSubject?.hasData ? weakestSubject.subject : settings.subjects[0] || 'your core subject';

  if (action === 'study_plan') {
    const steps = [];
    if (neglected.length > 0) {
      steps.push(
        `1. Priority Catch-Up (${neglected[0]}): Do a focused 45-minute active recall block today to clear the ${alerts.find((a) => a.subject === neglected[0])?.daysSince || 3}-day gap.`
      );
    } else {
      steps.push(`1. Core Focus (${weak}): Complete one 45-minute problem-solving session today.`);
    }

    if (recoveryPlan.needsRecovery) {
      steps.push(
        `2. Weekly Goal Pace: Spread your remaining ${formatDuration(recoveryPlan.remainingMinutes)} across ${recoveryPlan.suggestedDays} days (~${formatDuration(recoveryPlan.dailyMinutesNeeded)}/day).`
      );
    } else {
      steps.push('2. Maintain Momentum: Your weekly hour target is met — switch to light 30-minute spaced-repetition reviews.');
    }

    steps.push(
      `3. Confidence Boost (${weak}): End with 5 self-test questions and log your updated 1–5 confidence rating.`
    );

    return {
      source: 'local-engine',
      reply: steps.join('\n\n'),
    };
  }

  if (action === 'diagnose') {
    const lines = [
      `• Progress: You've logged ${formatDuration(weeklyProgress.totalMinutes)} (${weeklyProgress.progressPercent}% of your ${weeklyProgress.targetHours}h weekly goal).`,
      weakestSubject?.hasData
        ? `• Risk Area: ${weakestSubject.subject} has the lowest average confidence (${weakestSubject.averageConfidence.toFixed(1)}/5).`
        : '• Risk Area: Log confidence ratings (1–5) on your sessions to unlock weakness detection.',
      neglected.length > 0
        ? `• Next Action: Start a 45m revision session in ${neglected[0]} before tackling new chapters.`
        : `• Next Action: Schedule a 45m practice block for ${weak} today.`,
    ];
    return {
      source: 'local-engine',
      reply: lines.join('\n'),
    };
  }

  const q = (question || '').trim();
  const examNote =
    settings.examCountdown?.title && settings.examCountdown?.date
      ? ` for ${settings.examCountdown.title} (${settings.examCountdown.date})`
      : '';

  return {
    source: 'local-engine',
    reply: `Based on your current StudySprint data${examNote} (${formatDuration(weeklyProgress.totalMinutes)} in the last 7 days, weakest subject: ${weak}), here is a focused answer for "${q}":\n\nBreak this into a 35-minute active recall block followed by 10 minutes of self-testing on ${weak}. Log the session afterward so your confidence trend and Recovery Mode update automatically.`,
  };
}

/**
 * Requests AI coaching from /api/ai-coach (Gemini when configured) with seamless local fallback.
 */
export async function requestAICoach({
  action = 'study_plan',
  settings,
  sessions,
  weeklyProgress,
  weakestSubject,
  alerts,
  recoveryPlan,
  question = '',
}) {
  const payload = {
    action,
    question,
    profile: {
      studentName: settings.studentName,
      schoolName: settings.schoolName,
      academicTrack: settings.academicTrack || 'General',
      examTitle: settings.examCountdown?.title || '',
      examDate: settings.examCountdown?.date || '',
    },
    metrics: {
      weeklyGoalHours: settings.weeklyGoalHours,
      weeklyHours: weeklyProgress.totalHours,
      progressPercent: weeklyProgress.progressPercent,
      remainingHours: weeklyProgress.remainingHours,
      weakestSubject: weakestSubject?.hasData ? weakestSubject.subject : null,
      neglectedSubjects: alerts.filter((a) => a.type === 'neglected' && a.subject).map((a) => a.subject),
      recentTopics: sessions.slice(0, 8).map((s) => `${s.subject}: ${s.topic} (${s.confidence}/5)`),
    },
  };

  const isStaticLocalServer =
    typeof window !== 'undefined' &&
    (window.location.hostname === '127.0.0.1' || window.location.hostname === 'localhost') &&
    (window.location.port === '4173' || window.location.port === '5173');

  if (!isStaticLocalServer) {
    try {
      const res = await fetch('/api/ai-coach', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (res.ok) {
        const data = await res.json();
        if (data && data.source === 'gemini' && data.reply) {
          return data;
        }
      }
    } catch {
      // Offline or network error -> fall through to local engine
    }
  }

  return buildLocalFallback({
    action,
    settings,
    weeklyProgress,
    weakestSubject,
    alerts,
    recoveryPlan,
    question,
  });
}
