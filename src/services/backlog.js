import { addDaysISO, daysBetweenISO, getTodayISO } from '../utils/dates.js';

export function getBacklogStorageKey(userId) {
  return `studysprint_backlog_${userId || 'default'}`;
}

export function loadBacklog(userId) {
  try {
    const raw = window.localStorage.getItem(getBacklogStorageKey(userId));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveBacklog(items, userId) {
  try {
    window.localStorage.setItem(getBacklogStorageKey(userId), JSON.stringify(items));
    return true;
  } catch {
    return false;
  }
}

const DIFFICULTY_MINUTES = {
  Easy: 45,
  Medium: 75,
  Hard: 120,
};

export function createBacklogChapter({
  subject,
  chapter,
  examDate = '',
  difficulty = 'Medium',
  estimatedMinutes = null,
}) {
  const cleanDifficulty = DIFFICULTY_MINUTES[difficulty] ? difficulty : 'Medium';
  const mins =
    typeof estimatedMinutes === 'number' && Number.isFinite(estimatedMinutes) && estimatedMinutes >= 15
      ? Math.round(estimatedMinutes)
      : DIFFICULTY_MINUTES[cleanDifficulty];

  return {
    id: `bkl_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    subject: (subject || 'General').trim(),
    chapter: (chapter || '').trim(),
    examDate: examDate || '',
    difficulty: cleanDifficulty,
    estimatedMinutes: mins,
    completedMinutes: 0,
    cleared: false,
    createdAt: new Date().toISOString(),
  };
}

/**
 * Backlog Triage Engine ("Pending se Prepared" on autopilot):
 * Auto-recalculates daily rescue slices based on remaining chapters, exam dates, and daily study budget.
 * Never guilts the student if they miss a day — simply re-slices from today forward.
 */
export function calculateBacklogRescuePlan(
  chapters = [],
  dailyStudyMinutes = 90,
  referenceISO = getTodayISO()
) {
  const pending = chapters.filter((c) => !c.cleared);
  const clearedCount = chapters.length - pending.length;

  if (pending.length === 0) {
    return {
      totalChapters: chapters.length,
      pendingCount: 0,
      clearedCount,
      totalRemainingMinutes: 0,
      recommendedDailyRescueMinutes: 0,
      estimatedClearDate: referenceISO,
      todayMissions: [],
    };
  }

  const dailyRescueBudget = Math.max(25, Math.min(120, Math.round(dailyStudyMinutes * 0.6)));

  const scored = pending
    .map((item) => {
      const remainingMinutes = Math.max(
        15,
        (item.estimatedMinutes || 60) - (item.completedMinutes || 0)
      );
      const daysLeft = item.examDate ? daysBetweenISO(referenceISO, item.examDate) : null;
      const urgencyScore =
        daysLeft === null
          ? 20
          : daysLeft <= 0
            ? 100
            : daysLeft <= 7
              ? 85
              : daysLeft <= 21
                ? 60
                : 35;
      const diffBonus = item.difficulty === 'Hard' ? 15 : item.difficulty === 'Medium' ? 8 : 0;
      return {
        ...item,
        remainingMinutes,
        daysLeft,
        priorityScore: urgencyScore + diffBonus,
      };
    })
    .sort((a, b) => b.priorityScore - a.priorityScore);

  const totalRemainingMinutes = scored.reduce((sum, item) => sum + item.remainingMinutes, 0);
  const daysToClear = Math.max(1, Math.ceil(totalRemainingMinutes / dailyRescueBudget));
  const estimatedClearDate = addDaysISO(referenceISO, daysToClear);

  // Build up to 2 bite-sized rescue missions for today within dailyRescueBudget
  let budgetLeft = dailyRescueBudget;
  const todayMissions = [];

  for (const item of scored) {
    if (todayMissions.length >= 2 || budgetLeft < 15) break;
    const slice = Math.min(item.remainingMinutes, Math.min(40, Math.max(20, Math.round(budgetLeft / 5) * 5)));
    budgetLeft -= slice;
    todayMissions.push({
      chapterId: item.id,
      subject: item.subject,
      chapter: item.chapter,
      difficulty: item.difficulty,
      sliceMinutes: slice,
      remainingMinutes: item.remainingMinutes,
      daysLeft: item.daysLeft,
      urgencyLabel:
        item.daysLeft !== null && item.daysLeft <= 7
          ? item.daysLeft <= 0
            ? 'Exam due now'
            : `${item.daysLeft}d to exam`
          : `${item.difficulty} backlog`,
    });
  }

  return {
    totalChapters: chapters.length,
    pendingCount: pending.length,
    clearedCount,
    totalRemainingMinutes,
    recommendedDailyRescueMinutes: dailyRescueBudget,
    daysToClear,
    estimatedClearDate,
    todayMissions,
  };
}
