import { daysBetweenISO, getTodayISO } from '../utils/dates.js';
import { calculateBacklogRescuePlan } from './backlog.js';
import { getDueFlashcards } from './flashcards.js';

const TIME_WINDOW_LABELS = {
  morning: 'Morning (6–10 AM)',
  afternoon: 'Afternoon (12–4 PM)',
  evening: 'Evening (5–9 PM)',
  night: 'Late Night (9 PM+)',
};

const GOAL_LABELS = {
  exams: 'Exam Prep Mode',
  consistency: 'Daily Habit Mode',
  catchup: 'Backlog Catch-Up',
  deep: 'Deep Understanding',
};

function roundTo5(val, min = 15, max = 60) {
  return Math.min(max, Math.max(min, Math.round(val / 5) * 5));
}

/**
 * Generates up to 3 tailored starter tasks right after onboarding so a new student
 * never lands on an empty dashboard.
 */
export function generateStarterTasks(profile, referenceISO = getTodayISO()) {
  const subjects = Array.isArray(profile?.subjects) && profile.subjects.length > 0
    ? profile.subjects.filter((s) => s !== 'Other')
    : ['Mathematics', 'Science'];
  const weak = Array.isArray(profile?.weakSubjects) && profile.weakSubjects.length > 0
    ? profile.weakSubjects
    : subjects.slice(0, 1);
  const focusSubject = weak[0] || subjects[0] || 'Mathematics';
  const secondSubject = weak[1] || subjects.find((s) => s !== focusSubject) || subjects[0] || 'Science';
  const goal = profile?.studyGoal || 'exams';

  return [
    {
      title:
        goal === 'catchup'
          ? `List & clear your top missed topic in ${focusSubject}`
          : goal === 'exams'
            ? `Practice 10 key questions in ${focusSubject}`
            : `Revise core chapter notes in ${focusSubject}`,
      subject: focusSubject,
      priority: 'High',
      dueDate: referenceISO,
    },
    {
      title: `Do a 25m active recall sprint in ${secondSubject}`,
      subject: secondSubject,
      priority: 'Medium',
      dueDate: referenceISO,
    },
    {
      title: 'Create 3 flashcards from today’s toughest concept',
      subject: focusSubject,
      priority: 'Low',
      dueDate: referenceISO,
    },
  ];
}

/**
 * Builds a concrete, personalized "Today's Action Plan" of 2-3 study blocks
 * sized to the student's daily available study minutes, integrating backlog rescue missions.
 */
export function buildTodayPlan({
  settings,
  sessions = [],
  tasks = [],
  flashcards = [],
  backlogChapters = [],
  weakestSubject = null,
  alerts = [],
  referenceISO = getTodayISO(),
}) {
  const subjects = Array.isArray(settings?.subjects) && settings.subjects.length > 0
    ? settings.subjects.filter((s) => s !== 'Other')
    : ['Mathematics', 'Science'];

  const targetDailyMinutes = Math.max(
    30,
    Math.min(
      240,
      typeof settings?.dailyStudyMinutes === 'number' && Number.isFinite(settings.dailyStudyMinutes)
        ? Math.round(settings.dailyStudyMinutes)
        : 90
    )
  );

  const preferredTime = settings?.preferredTime || 'evening';
  const studyGoal = settings?.studyGoal || 'exams';
  const selectedWeak = Array.isArray(settings?.weakSubjects) ? settings.weakSubjects : [];

  const todayMinutes = sessions
    .filter((s) => s.date === referenceISO)
    .reduce((sum, s) => sum + s.minutes, 0);

  const remainingDailyMinutes = Math.max(0, targetDailyMinutes - todayMinutes);
  const dueCards = getDueFlashcards(flashcards, referenceISO);
  const backlogPlan = calculateBacklogRescuePlan(backlogChapters, targetDailyMinutes, referenceISO);
  const pendingTasks = tasks
    .filter((t) => !t.completed)
    .sort((a, b) => {
      const rank = { High: 3, Medium: 2, Low: 1 };
      return (rank[b.priority] || 0) - (rank[a.priority] || 0);
    });

  const neglectedSubjects = alerts
    .filter((a) => a.type === 'neglected' && a.subject && a.subject !== 'Other')
    .map((a) => a.subject);

  const examDaysRemaining =
    settings?.examCountdown?.date && settings?.examCountdown?.title
      ? daysBetweenISO(referenceISO, settings.examCountdown.date)
      : null;

  const blocks = [];
  const usedSubjects = new Set();

  // Priority 1: Overdue SM-2 flashcards (quick win!)
  if (dueCards.length > 0) {
    const fcMinutes = roundTo5(Math.min(25, Math.max(15, dueCards.length * 2)), 10, 25);
    const fcSubject = dueCards[0].subject || subjects[0];
    blocks.push({
      id: 'plan-flashcards',
      type: 'flashcards',
      subject: fcSubject,
      topic: `Review ${dueCards.length} due ${dueCards.length === 1 ? 'flashcard' : 'flashcards'}`,
      minutes: fcMinutes,
      reason: `Spaced repetition keeps ${fcSubject} fresh before it fades.`,
      actionLabel: 'Review Cards',
      actionTarget: 'learning',
    });
  }

  // Priority 2: Top Backlog Rescue Mission (auto-sliced!)
  if (backlogPlan.todayMissions.length > 0 && blocks.length < 3) {
    const topMission = backlogPlan.todayMissions[0];
    usedSubjects.add(topMission.subject);
    blocks.push({
      id: `plan-backlog-${topMission.chapterId}`,
      type: 'backlog',
      backlogChapterId: topMission.chapterId,
      subject: topMission.subject,
      topic: topMission.chapter,
      minutes: topMission.sliceMinutes,
      reason: `Backlog Triage (${topMission.urgencyLabel}) · ${topMission.remainingMinutes}m left on this chapter.`,
      actionLabel: 'Start Rescue',
      actionTarget: 'sprint',
    });
  }

  // Priority 3: Top pending high-priority task
  if (pendingTasks.length > 0 && blocks.length < 3) {
    const topTask = pendingTasks[0];
    const taskSubject = topTask.subject || subjects[0];
    const taskMinutes = roundTo5(targetDailyMinutes * 0.4, 20, 45);
    usedSubjects.add(taskSubject);
    blocks.push({
      id: 'plan-task',
      type: 'task',
      subject: taskSubject,
      topic: topTask.title,
      minutes: taskMinutes,
      reason: `${topTask.priority} priority task on your list.`,
      actionLabel: 'Start Sprint',
      actionTarget: 'sprint',
    });
  }

  // Priority 4: Weakest subject (real lowest confidence OR onboarding weak pick)
  const weakCandidate =
    (weakestSubject?.hasData && weakestSubject.subject !== 'Other' ? weakestSubject.subject : null) ||
    selectedWeak.find((s) => !usedSubjects.has(s)) ||
    selectedWeak[0] ||
    null;

  if (weakCandidate && blocks.length < 3 && !usedSubjects.has(weakCandidate)) {
    const isFromConfidence = weakestSubject?.hasData && weakestSubject.subject === weakCandidate;
    const weakMinutes = roundTo5(
      studyGoal === 'exams' ? targetDailyMinutes * 0.45 : targetDailyMinutes * 0.35,
      20,
      50
    );
    usedSubjects.add(weakCandidate);
    blocks.push({
      id: 'plan-weak',
      type: 'weak',
      subject: weakCandidate,
      topic:
        examDaysRemaining !== null && examDaysRemaining >= 0 && examDaysRemaining <= 30
          ? `Exam drill: key questions in ${weakCandidate}`
          : `Focused revision on tough ${weakCandidate} concepts`,
      minutes: weakMinutes,
      reason: isFromConfidence
        ? `Lowest avg confidence (${weakestSubject.averageConfidence.toFixed(1)}/5) in your logs.`
        : 'Marked as a tough subject in your profile.',
      actionLabel: 'Start Sprint',
      actionTarget: 'sprint',
    });
  }

  // Fill remaining slots up to 3 blocks
  const fillPool = [
    ...neglectedSubjects,
    ...selectedWeak,
    ...subjects,
  ].filter((s) => s && !usedSubjects.has(s));

  while (blocks.length < 3 && fillPool.length > 0) {
    const nextSubject = fillPool.shift();
    if (usedSubjects.has(nextSubject)) continue;
    usedSubjects.add(nextSubject);
    const isNeglected = neglectedSubjects.includes(nextSubject);
    const mins = roundTo5(targetDailyMinutes / 3, 20, 40);
    blocks.push({
      id: `plan-fill-${blocks.length}`,
      type: isNeglected ? 'neglected' : 'momentum',
      subject: nextSubject,
      topic: isNeglected
        ? `Quick catch-up: core formulas & notes in ${nextSubject}`
        : `Active recall sprint in ${nextSubject}`,
      minutes: mins,
      reason: isNeglected
        ? `You haven't logged ${nextSubject} recently.`
        : `Balances your ${GOAL_LABELS[studyGoal] || 'study'} schedule.`,
      actionLabel: 'Start Sprint',
      actionTarget: 'sprint',
    });
  }

  const totalPlannedMinutes = blocks.reduce((sum, b) => sum + b.minutes, 0);

  return {
    targetDailyMinutes,
    todayMinutes,
    remainingDailyMinutes,
    totalPlannedMinutes,
    dueFlashcardsCount: dueCards.length,
    timeWindowLabel: TIME_WINDOW_LABELS[preferredTime] || TIME_WINDOW_LABELS.evening,
    goalLabel: GOAL_LABELS[studyGoal] || GOAL_LABELS.exams,
    blocks: blocks.slice(0, 3),
  };
}
