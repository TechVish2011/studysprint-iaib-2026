import assert from 'node:assert/strict';
import test from 'node:test';
import {
  addDaysISO,
  daysBetweenISO,
  getLastSevenDaysWindow,
  getTodayISO,
  parseLocalDate,
} from '../src/utils/dates.js';
import { validateSessionInput } from '../src/utils/validation.js';
import {
  getSubjectBreakdown,
  getWeakestSubject,
  getWeeklyProgress,
} from '../src/services/calculations.js';
import { generateSmartAlerts } from '../src/services/alerts.js';
import { calculateSprintScores, getLeagueProgress } from '../src/services/scoring.js';
import { evaluateWeeklyChallenges } from '../src/services/challenges.js';
import { evaluateAchievements } from '../src/services/achievements.js';
import { generateRecoveryPlan, runWhatIfSimulation } from '../src/services/intelligence.js';
import { createFlashcard, getDueFlashcards, reviewFlashcard } from '../src/services/flashcards.js';
import { buildTodayPlan, generateStarterTasks } from '../src/services/dailyPlan.js';
import { calculateBacklogRescuePlan, createBacklogChapter } from '../src/services/backlog.js';
import { buildOfflineProofQuiz } from '../src/services/proofQuiz.js';
import { evaluateScientific } from '../src/services/sciCalc.js';
import { buildCompetitionStandings, buildLeaderboardEntry } from '../src/services/competition.js';
import {
  getStudyDataChanges,
  loadPendingStudySync,
  mergeStudyDataChanges,
  reconcileStudyData,
  savePendingStudySync,
} from '../src/services/storage.js';

test('leaderboard ranks only shared profiles and uses the same order for every viewer', () => {
  const entries = [{ id: 'a', name: 'Alice', weeklyXP: 10 }, { id: 'b', name: 'Bob', weeklyXP: 10 }];
  assert.deepEqual(buildCompetitionStandings({ userId: 'private', entries }).map((entry) => entry.id), ['a', 'b']);
  const forBob = buildCompetitionStandings({ userId: 'b', entries });
  assert.deepEqual(forBob.map((entry) => entry.id), ['a', 'b']);
  assert.equal(forBob[1].isCurrentUser, true);
  assert.deepEqual(buildLeaderboardEntry({ name: 'a'.repeat(60), school: '', weeklyXP: 2.7, allTimeXP: -1 }), {
    name: 'a'.repeat(40), school: 'Independent', weeklyXP: 3, allTimeXP: 0, weeklyMinutes: 0, streakDays: 0,
  });
});

test('cloud transactions preserve independent additions, deletions and settings changes', () => {
  const baseline = { tasks: [{ id: 'removed' }, { id: 'updated', completed: false }], settings: { goal: 10, name: 'Student' } };
  const remote = { tasks: [...baseline.tasks, { id: 'remote' }], settings: { goal: 10, name: 'Remote rename' } };
  const local = { tasks: [{ id: 'local' }, { id: 'updated', completed: true }], settings: { goal: 15, name: 'Student' } };
  assert.deepEqual(mergeStudyDataChanges(remote, baseline, local), {
    tasks: [{ id: 'local' }, { id: 'updated', completed: true }, { id: 'remote' }],
    settings: { goal: 15, name: 'Remote rename' },
  });
});

test('remote snapshots update clean categories without writing them back', () => {
  const initial = { sessions: [], settings: { subjects: ['Math'] }, diaryEntries: [] };
  const remote = { sessions: [{ id: 'remote' }], settings: { weeklyGoalHours: 10 } };
  const synced = reconcileStudyData({ data: initial, baseline: initial }, remote);

  assert.equal(synced.cloudReady, true);
  assert.deepEqual(synced.data.sessions, remote.sessions);
  assert.deepEqual(synced.data.settings, { subjects: ['Math'], weeklyGoalHours: 10 });
  assert.deepEqual(getStudyDataChanges(synced), {});
});

test('queued edits survive snapshots while other categories keep syncing', () => {
  const tasks = [];
  const diaryEntries = [{ id: 'local' }];
  const state = { data: { tasks, diaryEntries }, baseline: { tasks } };
  const remote = { tasks: [{ id: 'remote-task' }], diaryEntries: [{ id: 'remote-diary' }] };
  const synced = reconcileStudyData(state, remote);

  assert.deepEqual(synced.data.tasks, remote.tasks);
  assert.deepEqual(getStudyDataChanges(synced), { diaryEntries });
});

test('only a confirmed missing document on first sync uploads the initial data', () => {
  const data = { tasks: [{ id: 'local' }] };
  const initial = { data, baseline: data, cloudReady: false };
  const missing = reconcileStudyData(initial, null);
  assert.equal(missing.bootstrapping, true);
  assert.deepEqual(getStudyDataChanges(missing), {});
  assert.equal(reconcileStudyData(missing, { tasks: [] }).bootstrapping, false);
  assert.equal(reconcileStudyData({ ...initial, cloudReady: true }, null).bootstrapping, undefined);
});

test('pending cloud writes are isolated by account in local storage', (t) => {
  const storage = new Map();
  const originalWindow = Object.getOwnPropertyDescriptor(globalThis, 'window');
  Object.defineProperty(globalThis, 'window', {
    configurable: true,
    value: { localStorage: {
      getItem: (key) => storage.get(key) ?? null,
      setItem: (key, value) => storage.set(key, value),
      removeItem: (key) => storage.delete(key),
    } },
  });
  t.after(() => {
    if (originalWindow) Object.defineProperty(globalThis, 'window', originalWindow);
    else delete globalThis.window;
  });

  savePendingStudySync('account-a', ['diaryEntries']);
  savePendingStudySync('account-b', ['tasks']);
  assert.deepEqual(loadPendingStudySync('account-a'), ['diaryEntries']);
  assert.deepEqual(loadPendingStudySync('account-b'), ['tasks']);
  savePendingStudySync('account-a', []);
  assert.deepEqual(loadPendingStudySync('account-a'), []);
  assert.deepEqual(loadPendingStudySync('account-b'), ['tasks']);
});

test('SM-2 flashcards schedule next due dates correctly', () => {
  const ref = getTodayISO();
  const nextDay = addDaysISO(ref, 1);
  const card = createFlashcard({ subject: 'Physics', front: 'F = ?', back: 'm * a' });
  assert.equal(getDueFlashcards([card], ref).length, 1);

  const reviewedGood = reviewFlashcard(card, 3, ref);
  assert.equal(reviewedGood.intervalDays, 1);
  assert.equal(reviewedGood.dueDate, nextDay);
  assert.equal(getDueFlashcards([reviewedGood], ref).length, 0);

  const reviewedAgain = reviewFlashcard(reviewedGood, 1, nextDay);
  assert.equal(reviewedAgain.repetitions, 0);
  assert.equal(reviewedAgain.intervalDays, 1);
});

test('parseLocalDate rejects impossible calendar dates', () => {
  assert.equal(parseLocalDate('2026-02-30'), null);
  assert.equal(parseLocalDate('2026-04-31'), null);
  assert.equal(parseLocalDate('2026-13-01'), null);
  assert.equal(parseLocalDate('not-a-date'), null);
  assert.notEqual(parseLocalDate('2026-02-28'), null);
});

test('validateSessionInput rejects impossible dates and negative minutes', () => {
  const res = validateSessionInput({
    date: '2026-02-30',
    subject: 'Mathematics',
    topic: 'Algebra',
    minutes: -10,
    confidence: 6,
  });
  assert.equal(res.isValid, false);
  assert.ok(res.errors.date);
  assert.ok(res.errors.minutes);
  assert.ok(res.errors.confidence);
});

test('rolling 7-day window includes today and preceding 6 days only', () => {
  const ref = '2026-12-17';
  const win = getLastSevenDaysWindow(ref);
  assert.equal(win.startISO, '2026-12-11');
  assert.equal(win.endISO, '2026-12-17');
  assert.equal(win.dates.length, 7);

  const sessions = [
    { id: '1', date: '2026-12-17', subject: 'Mathematics', topic: 'T1', minutes: 60, confidence: 4 },
    { id: '2', date: '2026-12-11', subject: 'Science', topic: 'T2', minutes: 60, confidence: 2 },
    { id: '3', date: '2026-12-10', subject: 'English', topic: 'T3', minutes: 120, confidence: 5 },
  ];

  const weekly = getWeeklyProgress(sessions, 10, ref);
  assert.equal(weekly.totalMinutes, 120);
  assert.equal(weekly.remainingMinutes, 480);
  assert.equal(weekly.sessionsCount, 2);
});

test('weakest subject handles ties transparently', () => {
  const sessions = [
    { id: '1', date: '2026-12-16', subject: 'Mathematics', topic: 'A', minutes: 45, confidence: 2 },
    { id: '2', date: '2026-12-15', subject: 'Science', topic: 'B', minutes: 45, confidence: 2 },
    { id: '3', date: '2026-12-15', subject: 'English', topic: 'C', minutes: 45, confidence: 5 },
  ];
  const breakdown = getSubjectBreakdown(sessions, ['Mathematics', 'Science', 'English'], '2026-12-17');
  const weakest = getWeakestSubject(breakdown);
  assert.equal(weakest.hasData, true);
  assert.equal(weakest.isTie, true);
  assert.deepEqual(weakest.tiedSubjects, ['Mathematics', 'Science']);
});

test('alerts compute exact neglected days and weekly remaining time', () => {
  const ref = '2026-12-17';
  const sessions = [
    { id: '1', date: addDaysISO(ref, -3), subject: 'Science', topic: 'Optics', minutes: 180, confidence: 4 },
  ];
  assert.equal(daysBetweenISO(addDaysISO(ref, -3), ref), 3);

  const alerts = generateSmartAlerts(
    sessions,
    { weeklyGoalHours: 10, subjects: ['Science', 'Mathematics'] },
    ref
  );
  assert.ok(alerts.some((a) => a.message === "You haven't studied Science for 3 days."));
  assert.ok(alerts.some((a) => a.message === "You're 7 hours short of this week's 10h target."));
});

test('fair scoring system caps daily session XP and computes league progression', () => {
  const ref = '2026-12-17';
  const sessions = [
    { id: '1', date: ref, subject: 'Mathematics', topic: 'A', minutes: 30, confidence: 4 },
    { id: '2', date: ref, subject: 'Science', topic: 'B', minutes: 30, confidence: 4 },
    { id: '3', date: ref, subject: 'English', topic: 'C', minutes: 30, confidence: 4 },
    { id: '4', date: ref, subject: 'Hindi', topic: 'D', minutes: 30, confidence: 4 },
    { id: '5', date: ref, subject: 'Other', topic: 'E', minutes: 30, confidence: 4 },
  ];
  const scores = calculateSprintScores({
    sessions,
    weeklyGoalHours: 14,
    completedChallengesCount: 1,
    unlockedAchievementXP: 25,
    referenceISO: ref,
  });
  // Max 4 rewarded sessions/day (80 XP) + 1 daily goal bonus (30 XP) + 1 challenge (100 XP) = 210 weekly XP
  assert.equal(scores.weeklyXP, 210);
  assert.equal(getLeagueProgress(300).current.name, 'Silver');
  assert.equal(getLeagueProgress(1200).current.name, 'Platinum');
});

test('challenges, achievements, recovery plan, and what-if simulator reflect stored records', () => {
  const ref = '2026-12-17';
  const sessions = [
    { id: '1', date: ref, subject: 'Mathematics', topic: 'Linear', minutes: 60, confidence: 4 },
    { id: '2', date: addDaysISO(ref, -1), subject: 'Science', topic: 'Atoms', minutes: 60, confidence: 2 },
    { id: '3', date: addDaysISO(ref, -2), subject: 'English', topic: 'Essay', minutes: 60, confidence: 5 },
  ];
  const challenges = evaluateWeeklyChallenges({
    sessions,
    weeklyGoalHours: 10,
    weakestSubject: { hasData: true, subject: 'Science' },
    referenceISO: ref,
  });
  const explorer = challenges.find((c) => c.id === 'subject-explorer');
  assert.equal(explorer.completed, true);

  const achievements = evaluateAchievements({
    sessions,
    weeklyGoalHours: 10,
    completedChallengesCount: 2,
    referenceISO: ref,
  });
  assert.equal(achievements.find((a) => a.id === 'first-step').unlocked, true);
  assert.equal(achievements.find((a) => a.id === 'deep-focus').unlocked, true);

  const recovery = generateRecoveryPlan(
    sessions,
    { weeklyGoalHours: 10, subjects: ['Mathematics', 'Science', 'English'] },
    ref
  );
  assert.equal(recovery.needsRecovery, true);
  assert.equal(recovery.remainingMinutes, 420);

  const sim = runWhatIfSimulation({
    sessions,
    settings: { weeklyGoalHours: 10, subjects: ['Mathematics', 'Science', 'English'] },
    scenarioSubject: 'Science',
    dailyMinutes: 60,
    daysPerWeek: 7,
    referenceISO: ref,
  });
  assert.equal(sim.projectedTotalMinutes, 600);
  assert.equal(sim.willMeetGoal, true);
});

test('buildTodayPlan prioritizes due flashcards, high-priority tasks, and weak subjects', () => {
  const ref = getTodayISO();
  const plan = buildTodayPlan({
    settings: {
      subjects: ['Physics', 'Chemistry', 'Mathematics', 'Other'],
      weakSubjects: ['Physics'],
      dailyStudyMinutes: 90,
      preferredTime: 'morning',
      studyGoal: 'exams',
      examCountdown: { title: 'JEE Main', date: addDaysISO(ref, 14) },
    },
    sessions: [],
    tasks: [
      { id: 't1', title: 'Organic reactions drill', subject: 'Chemistry', priority: 'High', completed: false },
    ],
    flashcards: [
      { id: 'f1', subject: 'Physics', front: 'v = ?', back: 'u + at', dueDate: ref },
    ],
    weakestSubject: { hasData: false },
    alerts: [],
    referenceISO: ref,
  });

  assert.equal(plan.dueFlashcardsCount, 1);
  assert.equal(plan.blocks.length, 3);
  assert.equal(plan.blocks[0].type, 'flashcards');
  assert.equal(plan.blocks[1].subject, 'Chemistry');
  assert.equal(plan.blocks[2].subject, 'Physics');
  assert.match(plan.timeWindowLabel, /Morning/);
});

test('generateStarterTasks returns 3 tailored tasks based on weak subjects', () => {
  const ref = getTodayISO();
  const tasks = generateStarterTasks(
    {
      subjects: ['Mathematics', 'Science', 'English'],
      weakSubjects: ['Mathematics', 'Science'],
      studyGoal: 'catchup',
    },
    ref
  );
  assert.equal(tasks.length, 3);
  assert.equal(tasks[0].subject, 'Mathematics');
  assert.equal(tasks[0].priority, 'High');
});

test('calculateBacklogRescuePlan prioritizes urgent exam chapters and auto-slices daily missions', () => {
  const ref = getTodayISO();
  const chapters = [
    createBacklogChapter({ subject: 'Physics', chapter: 'Rotational Motion', difficulty: 'Hard', examDate: addDaysISO(ref, 4) }),
    createBacklogChapter({ subject: 'Chemistry', chapter: 'Polymers', difficulty: 'Easy', examDate: addDaysISO(ref, 30) }),
  ];
  const plan = calculateBacklogRescuePlan(chapters, 90, ref);
  assert.equal(plan.pendingCount, 2);
  assert.equal(plan.todayMissions[0].chapter, 'Rotational Motion');
  assert.ok(plan.todayMissions[0].sliceMinutes >= 20 && plan.todayMissions[0].sliceMinutes <= 40);
});

test('buildOfflineProofQuiz returns 3 valid multiple-choice recall checks', () => {
  const quiz = buildOfflineProofQuiz({ subject: 'Mathematics', topic: 'Quadratic Equations' });
  assert.equal(quiz.length, 3);
  quiz.forEach((q) => {
    assert.equal(q.options.length, 4);
    assert.ok(q.answerIndex >= 0 && q.answerIndex <= 3);
  });
});

test('evaluateScientific handles trig, powers, factorials, roots, and safe errors', () => {
  assert.equal(evaluateScientific('sin(30) + sqrt(144)', { angleMode: 'DEG' }).value, 12.5);
  assert.equal(evaluateScientific('2^5 + 4!', { angleMode: 'DEG' }).value, 56);
  assert.equal(evaluateScientific('log(1000)', { angleMode: 'DEG' }).value, 3);
  assert.equal(evaluateScientific('ANS * 2', { angleMode: 'DEG', ans: 15 }).value, 30);
  assert.equal(evaluateScientific('10 / 0').ok, false);
});
