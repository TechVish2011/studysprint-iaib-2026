import { formatDuration } from './calculations.js';
import { getDueFlashcards } from './flashcards.js';

export const AI_BOTS = [
  {
    id: 'planner',
    name: 'Planner Bot',
    role: 'Schedule & Recovery Architect',
    description: 'Builds balanced 3-day study blocks around your daily time window, weak subjects, and pending tasks.',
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
    description: 'Targets your lowest-confidence, weak-tagged, and neglected subjects before exam deadlines.',
  },
  {
    id: 'accountability',
    name: 'Diary & Habit Bot',
    role: 'Reflection & Task Momentum',
    description: 'Reviews your personal diary mood, due flashcards, streaks, and pending tasks to keep daily consistency high.',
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
  flashcards = [],
  question,
  reason = '',
}) {
  const neglected = alerts.filter((a) => a.type === 'neglected' && a.subject).map((a) => a.subject);
  const weakFromProfile = Array.isArray(settings.weakSubjects) ? settings.weakSubjects : [];
  const weak = weakestSubject?.hasData
    ? weakestSubject.subject
    : weakFromProfile[0] || settings.subjects[0] || 'your core subject';
  const pendingTasks = tasks.filter((t) => !t.completed);
  const dueCards = getDueFlashcards(flashcards);
  const latestDiary = diaryEntries[0];
  const dailyBudget = settings.dailyStudyMinutes || 90;
  const bestWindow = settings.preferredTime || 'evening';

  if (action === 'study_plan') {
    const steps = [];
    if (dueCards.length > 0) {
      steps.push(
        `1. Quick Warm-Up (Flashcards): Clear ${dueCards.length} overdue ${dueCards.length === 1 ? 'card' : 'cards'} (~${Math.min(20, Math.max(10, dueCards.length * 2))}m) at the start of your ${bestWindow} block.`
      );
    } else if (pendingTasks.length > 0) {
      steps.push(
        `1. Clear Top Task (${pendingTasks[0].subject}): Finish "${pendingTasks[0].title}" in a focused ${Math.min(45, Math.round(dailyBudget * 0.45))}m block.`
      );
    } else if (neglected.length > 0) {
      steps.push(
        `1. Priority Catch-Up (${neglected[0]}): Do a focused ${Math.min(45, Math.round(dailyBudget * 0.45))}m active recall block today.`
      );
    } else {
      steps.push(
        `1. Core Focus (${weak}): Complete one ${Math.min(45, Math.round(dailyBudget * 0.45))}m problem-solving sprint in your ${bestWindow} slot.`
      );
    }

    if (recoveryPlan.needsRecovery) {
      steps.push(
        `2. Weekly Pace (${dailyBudget}m/day budget): Spread your remaining ${formatDuration(recoveryPlan.remainingMinutes)} across ${recoveryPlan.suggestedDays} days (~${formatDuration(recoveryPlan.dailyMinutesNeeded)}/day).`
      );
    } else {
      steps.push('2. Maintain Momentum: Your weekly hour target is met — switch to 25–30m spaced-repetition & past-paper drills.');
    }

    steps.push(
      `3. Confidence Check (${weak}): End with 5 self-test questions, log your 1–5 confidence, and jot a 1-line diary note.`
    );

    return { source: 'local-engine', reason, botId, reply: steps.join('\n\n') };
  }

  if (action === 'diagnose') {
    const lines = [
      `• Progress: ${formatDuration(weeklyProgress.totalMinutes)} logged (${weeklyProgress.progressPercent}% of ${weeklyProgress.targetHours}h weekly goal) · Daily budget: ${dailyBudget}m (${bestWindow}).`,
      `• Queue: ${pendingTasks.length} pending ${pendingTasks.length === 1 ? 'task' : 'tasks'} · ${dueCards.length} flashcards due today.`,
      weakestSubject?.hasData
        ? `• Risk Area: ${weakestSubject.subject} has the lowest average confidence (${weakestSubject.averageConfidence.toFixed(1)}/5).`
        : weakFromProfile.length > 0
          ? `• Focus Target: You marked ${weakFromProfile.join(', ')} as toughest — log a session with confidence (1–5) to track improvement.`
          : '• Risk Area: Log confidence ratings (1–5) on your sessions to unlock weakness detection.',
      latestDiary
        ? `• Reflection Check: Latest diary mood was "${latestDiary.mood}" on ${latestDiary.date} — match today’s block difficulty to your energy.`
        : `• Next Action: Start a ${Math.min(40, Math.round(dailyBudget * 0.4))}m sprint in ${neglected[0] || weak} today.`,
    ];
    return { source: 'local-engine', reason, botId, reply: lines.join('\n') };
  }

  const q = (question || '').trim();
  const qLower = q.toLowerCase();
  const botPrefix =
    botId === 'tutor'
      ? `Concept Tutor (${weak})`
      : botId === 'strategist'
        ? 'Exam Strategist'
        : botId === 'accountability'
          ? 'Diary & Habit Coach'
          : 'Planner Bot';

  let tailored = '';
  if (qLower.includes('flashcard') || qLower.includes('recall') || qLower.includes('memor')) {
    tailored =
      dueCards.length > 0
        ? `You have ${dueCards.length} flashcards due right now. Spend the first 15 minutes of your ${bestWindow} session clearing them, then write 2–3 new cards for your toughest ${weak} concept.`
        : `You have 0 flashcards due today. Create 3–5 Q&A cards on ${weak} right after your next sprint so spaced repetition keeps them locked in.`;
  } else if (qLower.includes('time') || qLower.includes('schedule') || qLower.includes('plan') || qLower.includes('busy')) {
    const half = Math.max(20, Math.round(dailyBudget / 2));
    tailored = `With a ${dailyBudget}m daily budget in your ${bestWindow} window, split it into two sprints: ${half}m on ${weak} and ${Math.max(15, dailyBudget - half)}m on ${pendingTasks[0]?.subject || neglected[0] || 'revision'}. Stop when the timer ends and log your confidence.`;
  } else if (qLower.includes('exam') || qLower.includes('test') || qLower.includes('score')) {
    const examLabel = settings.examCountdown?.title || 'your upcoming exam';
    tailored = `For ${examLabel}, prioritize active problem-solving over re-reading notes: spend 60% of today’s ${dailyBudget}m on ${weak} practice questions and 40% reviewing mistakes in ${neglected[0] || weak}.`;
  } else if (qLower.includes('tired') || qLower.includes('stress') || qLower.includes('motivat') || qLower.includes('focus')) {
    tailored = `Drop to a single friction-free 20-minute sprint on ${pendingTasks[0]?.title || weak}. Finishing one short block protects your momentum without burning you out${latestDiary ? ` (last diary mood: "${latestDiary.mood}")` : ''}.`;
  } else {
    tailored = `With your ${settings.academicTrack || 'study'} profile (${dailyBudget}m/day in the ${bestWindow}, ${pendingTasks.length} pending tasks, ${dueCards.length} due flashcards, weakest focus: ${weak}), start one focused ${Math.min(35, Math.round(dailyBudget * 0.4))}m block on ${weak} and check off your highest-priority task.`;
  }

  return {
    source: 'local-engine',
    reason,
    botId,
    reply: `[${botPrefix} · Offline Mode] For "${q}":\n\n${tailored}`,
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
  flashcards = [],
  question = '',
  modelId = 'auto',
}) {
  const pendingTasks = tasks.filter((t) => !t.completed);
  const dueCards = getDueFlashcards(flashcards);
  const latestDiary = diaryEntries[0];

  const payload = {
    botId,
    action,
    modelId,
    question,
    profile: {
      studentName: settings.studentName,
      schoolName: settings.schoolName,
      academicTrack: settings.academicTrack || 'General',
      studyGoal: settings.studyGoal || 'exams',
      dailyStudyMinutes: settings.dailyStudyMinutes || 90,
      preferredTime: settings.preferredTime || 'evening',
      weakSubjects: Array.isArray(settings.weakSubjects) ? settings.weakSubjects : [],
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
      dueFlashcardsCount: dueCards.length,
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

  let fallbackReason = '';
  if (!isStaticLocalServer) {
    try {
      const res = await fetch('/api/ai-coach', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (res.ok) {
        const data = await res.json();
        if (data && (data.source === 'gemini' || data.source === 'arena') && data.reply) {
          return data;
        }
        fallbackReason = data?.reason || '';
      }
    } catch {
      fallbackReason = 'Offline or unreachable API';
    }
  }

  return buildLocalFallback({
    botId,
    action,
    settings,
    weeklyProgress,
    weakestSubject,
    alerts,
    recoveryPlan,
    tasks,
    diaryEntries,
    flashcards,
    question,
    reason: fallbackReason,
  });
}
