import { formatDuration } from './calculations.js';

export const AI_BOTS = [
  {
    id: 'planner',
    name: 'Planner Bot',
    role: 'Schedule & Recovery Architect',
    description: 'Builds balanced 3-day study blocks around your remaining weekly hours and pending tasks.',
  },
  {
    id: 'tutor',
    name: 'Concept Tutor Bot',
    role: 'Topic Explainer & Active Recall',
    description: 'Breaks down tough topics from your logged sessions and quizzes you with recall prompts.',
  },
  {
    id: 'strategist',
    name: 'Exam Strategist Bot',
    role: 'Weakness & Confidence Coach',
    description: 'Targets your lowest-confidence and neglected subjects before exam deadlines.',
  },
  {
    id: 'accountability',
    name: 'Diary & Habit Bot',
    role: 'Reflection & Task Momentum',
    description: 'Reviews your personal diary mood, streaks, and pending tasks to keep daily consistency high.',
  },
];

function buildLocalFallback({
  botId,
  action,
  settings,
  weeklyProgress,
  weakestSubject,
  alerts,
  recoveryPlan,
  tasks = [],
  diaryEntries = [],
  question,
}) {
  const neglected = alerts.filter((a) => a.type === 'neglected' && a.subject).map((a) => a.subject);
  const weak = weakestSubject?.hasData ? weakestSubject.subject : settings.subjects[0] || 'your core subject';
  const pendingTasks = tasks.filter((t) => !t.completed);
  const latestDiary = diaryEntries[0];

  if (action === 'study_plan') {
    const steps = [];
    if (pendingTasks.length > 0) {
      steps.push(
        `1. Clear Top Task (${pendingTasks[0].subject}): Finish "${pendingTasks[0].title}" in a focused 40-minute block.`
      );
    } else if (neglected.length > 0) {
      steps.push(
        `1. Priority Catch-Up (${neglected[0]}): Do a focused 45-minute active recall block today.`
      );
    } else {
      steps.push(`1. Core Focus (${weak}): Complete one 45-minute problem-solving session today.`);
    }

    if (recoveryPlan.needsRecovery) {
      steps.push(
        `2. Weekly Goal Pace: Spread your remaining ${formatDuration(recoveryPlan.remainingMinutes)} across ${recoveryPlan.suggestedDays} days (~${formatDuration(recoveryPlan.dailyMinutesNeeded)}/day).`
      );
    } else {
      steps.push('2. Maintain Momentum: Your weekly hour target is met — switch to 30-minute spaced-repetition reviews.');
    }

    steps.push(
      `3. Confidence Check (${weak}): End with 5 self-test questions, log your 1–5 confidence, and jot a 1-line diary reflection.`
    );

    return { source: 'local-engine', botId, reply: steps.join('\n\n') };
  }

  if (action === 'diagnose') {
    const lines = [
      `• Progress: ${formatDuration(weeklyProgress.totalMinutes)} logged (${weeklyProgress.progressPercent}% of ${weeklyProgress.targetHours}h weekly goal) · ${pendingTasks.length} pending tasks.`,
      weakestSubject?.hasData
        ? `• Risk Area: ${weakestSubject.subject} has the lowest average confidence (${weakestSubject.averageConfidence.toFixed(1)}/5).`
        : '• Risk Area: Log confidence ratings (1–5) on your sessions to unlock weakness detection.',
      latestDiary
        ? `• Reflection Check: Latest diary mood was "${latestDiary.mood}" on ${latestDiary.date} — match today’s block difficulty to your energy.`
        : `• Next Action: Start a 45m revision session in ${neglected[0] || weak} today.`,
    ];
    return { source: 'local-engine', botId, reply: lines.join('\n') };
  }

  const q = (question || '').trim();
  const botPrefix =
    botId === 'tutor'
      ? `Concept Tutor (${weak})`
      : botId === 'strategist'
        ? 'Exam Strategist'
        : botId === 'accountability'
          ? 'Diary & Habit Coach'
          : 'Planner Bot';

  return {
    source: 'local-engine',
    botId,
    reply: `[${botPrefix}] For "${q}":\n\nBased on your ${settings.academicTrack || 'study'} profile (${formatDuration(weeklyProgress.totalMinutes)} in last 7 days, ${pendingTasks.length} pending tasks, weakest subject: ${weak}), dedicate your next 35-minute block to active recall on ${weak} and 10 minutes to checking off your highest-priority task.`,
  };
}

export async function requestAICoach({
  botId = 'planner',
  action = 'study_plan',
  settings,
  sessions,
  weeklyProgress,
  weakestSubject,
  alerts,
  recoveryPlan,
  tasks = [],
  diaryEntries = [],
  question = '',
}) {
  const pendingTasks = tasks.filter((t) => !t.completed);
  const latestDiary = diaryEntries[0];

  const payload = {
    botId,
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
      pendingTasksCount: pendingTasks.length,
      pendingTasks: pendingTasks.slice(0, 5).map((t) => `${t.subject}: ${t.title} (${t.priority})`),
      latestDiary: latestDiary ? `${latestDiary.date} [${latestDiary.mood}]: ${latestDiary.note}` : '',
      recentTopics: sessions.slice(0, 8).map((s) => `${s.subject}: ${s.topic} (${s.confidence}/5)`),
    },
  };

  const isStaticLocalServer =
    typeof window !== 'undefined' &&
    (window.location.hostname === '127.0.0.1' || window.location.hostname === 'localhost') &&
    (window.location.port === '4173' || window.location.port === '5173');

  let apiNotice = '';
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
        if (data?.source === 'fallback') {
          apiNotice =
            data.reason === 'GEMINI_API_KEY not configured on server'
              ? 'Live Gemini is not configured on this Vercel deployment. Showing the local study engine instead.'
              : 'Live Gemini is unavailable right now. Showing the local study engine instead.';
        }
      } else {
        apiNotice = 'The live AI service returned an error. Showing the local study engine instead.';
      }
    } catch {
      apiNotice = 'The live AI service could not be reached. Showing the local study engine instead.';
    }
  }

  const fallback = buildLocalFallback({
    botId,
    action,
    settings,
    weeklyProgress,
    weakestSubject,
    alerts,
    recoveryPlan,
    tasks,
    diaryEntries,
    question,
  });
  return apiNotice ? { ...fallback, apiNotice } : fallback;
}
