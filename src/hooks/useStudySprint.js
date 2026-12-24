import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { evaluateAchievements } from '../services/achievements';
import { generateSmartAlerts } from '../services/alerts';
import {
  getDailyTrend,
  getLastSevenDaysSessions,
  getRevisionPriorities,
  getSubjectBreakdown,
  getWeakestSubject,
  getWeeklyProgress,
  sortSessionsNewestFirst,
} from '../services/calculations';
import { evaluateWeeklyChallenges } from '../services/challenges';
import {
  calculateBacklogRescuePlan,
  createBacklogChapter,
  loadBacklog,
  saveBacklog,
} from '../services/backlog';
import { buildTodayPlan } from '../services/dailyPlan';
import {
  createMistakeEntry,
  loadMistakes,
  saveMistakes,
} from '../services/doubtTutor';
import { buildCompetitionStandings, buildSchoolStandings } from '../services/competition';
import {
  calculateStudyStreaks,
  calculateWeekOverWeek,
  generateRecoveryPlan,
} from '../services/intelligence';
import {
  createFlashcard,
  loadFlashcards,
  reviewFlashcard,
  saveFlashcards,
} from '../services/flashcards';
import { calculateSprintScores } from '../services/scoring';
import {
  createSessionId,
  DEFAULT_SETTINGS,
  DEFAULT_SUBJECTS,
  loadDiaryEntries,
  loadSessions,
  loadSettings,
  loadTasks,
  saveDiaryEntries,
  saveSessions,
  saveSettings,
  saveTasks,
} from '../services/storage';
import { getTodayISO } from '../utils/dates';

export function useStudySprint(activeUser = null) {
  const userId = activeUser?.id || 'default';

  const [sessions, setSessions] = useState(() => loadSessions(userId).sessions);
  const [settings, setSettings] = useState(() => loadSettings(userId).settings);
  const [diaryEntries, setDiaryEntries] = useState(() => loadDiaryEntries(userId));
  const [tasks, setTasks] = useState(() => loadTasks(userId));
  const [flashcards, setFlashcards] = useState(() => loadFlashcards(userId));
  const [backlogChapters, setBacklogChapters] = useState(() => loadBacklog(userId));
  const [mistakes, setMistakes] = useState(() => loadMistakes(userId));
  const [corruptionNotice, setCorruptionNotice] = useState(() => {
    const s = loadSessions(userId);
    const st = loadSettings(userId);
    return s.recoveredFromCorruption || st.recoveredFromCorruption;
  });
  const [unlockedToast, setUnlockedToast] = useState(null);

  // Reload isolated storage whenever the active account changes
  useEffect(() => {
    const loadedSessions = loadSessions(userId);
    const loadedSettings = loadSettings(userId);
    setSessions(loadedSessions.sessions);
    setDiaryEntries(loadDiaryEntries(userId));
    setTasks(loadTasks(userId));
    setFlashcards(loadFlashcards(userId));
    setBacklogChapters(loadBacklog(userId));
    setMistakes(loadMistakes(userId));
    setSettings((prev) => ({
      ...loadedSettings.settings,
      studentName:
        activeUser && activeUser.name
          ? activeUser.name
          : loadedSettings.settings.studentName || prev.studentName,
    }));
    setCorruptionNotice(
      loadedSessions.recoveredFromCorruption || loadedSettings.recoveredFromCorruption
    );
  }, [userId, activeUser]);

  useEffect(() => {
    saveSessions(sessions, userId);
  }, [sessions, userId]);

  useEffect(() => {
    saveSettings(settings, userId);
  }, [settings, userId]);

  useEffect(() => {
    saveDiaryEntries(diaryEntries, userId);
  }, [diaryEntries, userId]);

  useEffect(() => {
    saveTasks(tasks, userId);
  }, [tasks, userId]);

  useEffect(() => {
    saveFlashcards(flashcards, userId);
  }, [flashcards, userId]);

  useEffect(() => {
    saveBacklog(backlogChapters, userId);
  }, [backlogChapters, userId]);

  useEffect(() => {
    saveMistakes(mistakes, userId);
  }, [mistakes, userId]);

  const referenceISO = getTodayISO();

  const sortedSessions = useMemo(() => sortSessionsNewestFirst(sessions), [sessions]);

  const lastSevenDaysSessions = useMemo(
    () => getLastSevenDaysSessions(sortedSessions, referenceISO),
    [sortedSessions, referenceISO]
  );

  const weeklyProgress = useMemo(
    () => getWeeklyProgress(sortedSessions, settings.weeklyGoalHours, referenceISO),
    [sortedSessions, settings.weeklyGoalHours, referenceISO]
  );

  const subjectBreakdown = useMemo(
    () => getSubjectBreakdown(sortedSessions, settings.subjects, referenceISO),
    [sortedSessions, settings.subjects, referenceISO]
  );

  const weakestSubject = useMemo(
    () => getWeakestSubject(subjectBreakdown),
    [subjectBreakdown]
  );

  const dailyTrend7 = useMemo(
    () => getDailyTrend(sortedSessions, 7, referenceISO),
    [sortedSessions, referenceISO]
  );

  const dailyTrend14 = useMemo(
    () => getDailyTrend(sortedSessions, 14, referenceISO),
    [sortedSessions, referenceISO]
  );

  const revisionPriorities = useMemo(
    () => getRevisionPriorities(subjectBreakdown),
    [subjectBreakdown]
  );

  const alerts = useMemo(
    () => generateSmartAlerts(sortedSessions, settings, referenceISO),
    [sortedSessions, settings, referenceISO]
  );

  const weekOverWeek = useMemo(
    () => calculateWeekOverWeek(sortedSessions, referenceISO),
    [sortedSessions, referenceISO]
  );

  const streaks = useMemo(
    () => calculateStudyStreaks(sortedSessions, referenceISO),
    [sortedSessions, referenceISO]
  );

  const backlogRescuePlan = useMemo(
    () =>
      calculateBacklogRescuePlan(
        backlogChapters,
        settings.dailyStudyMinutes || 90,
        referenceISO
      ),
    [backlogChapters, settings.dailyStudyMinutes, referenceISO]
  );

  const todayPlan = useMemo(
    () =>
      buildTodayPlan({
        settings,
        sessions: sortedSessions,
        tasks,
        flashcards,
        backlogChapters,
        backlogRescuePlan,
        mistakes,
        weakestSubject,
        alerts,
        referenceISO,
      }),
    [settings, sortedSessions, tasks, flashcards, backlogChapters, backlogRescuePlan, mistakes, weakestSubject, alerts, referenceISO]
  );

  const recoveryPlan = useMemo(
    () => generateRecoveryPlan(sortedSessions, settings, referenceISO),
    [sortedSessions, settings, referenceISO]
  );

  const challenges = useMemo(
    () =>
      evaluateWeeklyChallenges({
        sessions: sortedSessions,
        weeklyGoalHours: settings.weeklyGoalHours,
        weakestSubject,
        referenceISO,
      }),
    [sortedSessions, settings.weeklyGoalHours, weakestSubject, referenceISO]
  );

  const completedChallengesCount = useMemo(
    () => challenges.filter((c) => c.completed).length,
    [challenges]
  );

  const achievements = useMemo(
    () =>
      evaluateAchievements({
        sessions: sortedSessions,
        weeklyGoalHours: settings.weeklyGoalHours,
        completedChallengesCount,
        referenceISO,
      }),
    [sortedSessions, settings.weeklyGoalHours, completedChallengesCount, referenceISO]
  );

  const unlockedAchievementXP = useMemo(
    () =>
      achievements
        .filter((a) => a.unlocked)
        .reduce((sum, a) => sum + a.xpReward, 0),
    [achievements]
  );

  // Notify when a new achievement unlocks after initial mount
  const prevUnlockedIdsRef = useRef(null);
  useEffect(() => {
    const unlockedIds = new Set(achievements.filter((a) => a.unlocked).map((a) => a.id));
    if (prevUnlockedIdsRef.current === null) {
      prevUnlockedIdsRef.current = unlockedIds;
      return;
    }
    const newlyUnlocked = achievements.find(
      (a) => a.unlocked && !prevUnlockedIdsRef.current.has(a.id)
    );
    prevUnlockedIdsRef.current = unlockedIds;
    if (newlyUnlocked) {
      setUnlockedToast(newlyUnlocked);
    }
  }, [achievements]);

  const sprintScores = useMemo(
    () =>
      calculateSprintScores({
        sessions: sortedSessions,
        weeklyGoalHours: settings.weeklyGoalHours,
        completedChallengesCount,
        unlockedAchievementXP,
        referenceISO,
      }),
    [
      sortedSessions,
      settings.weeklyGoalHours,
      completedChallengesCount,
      unlockedAchievementXP,
      referenceISO,
    ]
  );

  const weeklyStandings = useMemo(
    () =>
      buildCompetitionStandings({
        activeUser,
        studentName: settings.studentName,
        schoolName: settings.schoolName,
        weeklyXP: sprintScores.weeklyXP,
        allTimeXP: sprintScores.allTimeXP,
        weeklyMinutes: weeklyProgress.totalMinutes,
        streakDays: streaks.currentStreak,
        mode: 'weekly',
      }),
    [
      activeUser,
      settings.studentName,
      settings.schoolName,
      sprintScores.weeklyXP,
      sprintScores.allTimeXP,
      weeklyProgress.totalMinutes,
      streaks.currentStreak,
    ]
  );

  const allTimeStandings = useMemo(
    () =>
      buildCompetitionStandings({
        activeUser,
        studentName: settings.studentName,
        schoolName: settings.schoolName,
        weeklyXP: sprintScores.weeklyXP,
        allTimeXP: sprintScores.allTimeXP,
        weeklyMinutes: weeklyProgress.totalMinutes,
        streakDays: streaks.currentStreak,
        mode: 'alltime',
      }),
    [
      activeUser,
      settings.studentName,
      settings.schoolName,
      sprintScores.weeklyXP,
      sprintScores.allTimeXP,
      weeklyProgress.totalMinutes,
      streaks.currentStreak,
    ]
  );

  const schoolStandings = useMemo(
    () => buildSchoolStandings(weeklyStandings),
    [weeklyStandings]
  );

  const addSession = useCallback((cleanedInput) => {
    const now = new Date().toISOString();
    const newSession = {
      id: createSessionId(),
      ...cleanedInput,
      createdAt: now,
      updatedAt: now,
    };
    setSessions((prev) => sortSessionsNewestFirst([newSession, ...prev]));
    return newSession;
  }, []);

  const updateSession = useCallback((id, cleanedInput) => {
    const now = new Date().toISOString();
    setSessions((prev) =>
      sortSessionsNewestFirst(
        prev.map((session) =>
          session.id === id
            ? {
                ...session,
                ...cleanedInput,
                updatedAt: now,
              }
            : session
        )
      )
    );
  }, []);

  const deleteSession = useCallback((id) => {
    setSessions((prev) => prev.filter((session) => session.id !== id));
  }, []);

  const updateWeeklyGoal = useCallback((weeklyGoalHours) => {
    setSettings((prev) => ({
      ...prev,
      weeklyGoalHours,
    }));
  }, []);

  const updateProfile = useCallback((profilePatch) => {
    setSettings((prev) => ({
      ...prev,
      ...profilePatch,
    }));
  }, []);

  const addSubject = useCallback((subjectName) => {
    setSettings((prev) => ({
      ...prev,
      subjects: [...prev.subjects, subjectName],
    }));
  }, []);

  const removeSubject = useCallback((subjectName) => {
    setSettings((prev) => ({
      ...prev,
      subjects: prev.subjects.filter((s) => s !== subjectName),
    }));
  }, []);

  const resetSubjects = useCallback(() => {
    setSettings((prev) => ({
      ...prev,
      subjects: [...DEFAULT_SUBJECTS],
    }));
  }, []);

  const updateExamCountdown = useCallback((examCountdown) => {
    setSettings((prev) => ({
      ...prev,
      examCountdown,
    }));
  }, []);

  const addTask = useCallback((taskInput) => {
    const newTask = {
      id: `tsk_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      ...taskInput,
      completed: false,
      createdAt: new Date().toISOString(),
    };
    setTasks((prev) => [newTask, ...prev]);
  }, []);

  const toggleTask = useCallback((id) => {
    setTasks((prev) =>
      prev.map((t) => (t.id === id ? { ...t, completed: !t.completed } : t))
    );
  }, []);

  const deleteTask = useCallback((id) => {
    setTasks((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const addDiaryEntry = useCallback((entryInput) => {
    const newEntry = {
      id: `dry_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      ...entryInput,
      createdAt: new Date().toISOString(),
    };
    setDiaryEntries((prev) => [newEntry, ...prev]);
  }, []);

  const deleteDiaryEntry = useCallback((id) => {
    setDiaryEntries((prev) => prev.filter((e) => e.id !== id));
  }, []);

  const addFlashcard = useCallback((cardInput) => {
    const card = createFlashcard(cardInput);
    setFlashcards((prev) => [card, ...prev]);
  }, []);

  const reviewFlashcardById = useCallback((id, quality) => {
    setFlashcards((prev) =>
      prev.map((c) => (c.id === id ? reviewFlashcard(c, quality) : c))
    );
  }, []);

  const deleteFlashcard = useCallback((id) => {
    setFlashcards((prev) => prev.filter((c) => c.id !== id));
  }, []);

  const updateTaskStatus = useCallback((id, status) => {
    setTasks((prev) =>
      prev.map((t) =>
        t.id === id ? { ...t, status, completed: status === 'done' } : t
      )
    );
  }, []);

  const addBacklogChapter = useCallback((input) => {
    const item = createBacklogChapter(input);
    setBacklogChapters((prev) => [item, ...prev]);
  }, []);

  const toggleBacklogChapter = useCallback((id) => {
    setBacklogChapters((prev) =>
      prev.map((item) => (item.id === id ? { ...item, cleared: !item.cleared } : item))
    );
  }, []);

  const logBacklogProgress = useCallback((id, minutesAdded) => {
    setBacklogChapters((prev) =>
      prev.map((item) => {
        if (item.id !== id) return item;
        const nextDone = (item.completedMinutes || 0) + Math.max(0, Math.round(minutesAdded || 0));
        return {
          ...item,
          completedMinutes: nextDone,
          cleared: nextDone >= (item.estimatedMinutes || 60) ? true : item.cleared,
        };
      })
    );
  }, []);

  const deleteBacklogChapter = useCallback((id) => {
    setBacklogChapters((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const addMistake = useCallback((input) => {
    const entry = createMistakeEntry(input);
    setMistakes((prev) => [entry, ...prev]);
  }, []);

  const toggleMistakeMastered = useCallback((id) => {
    setMistakes((prev) =>
      prev.map((m) => (m.id === id ? { ...m, mastered: !m.mastered } : m))
    );
  }, []);

  const deleteMistake = useCallback((id) => {
    setMistakes((prev) => prev.filter((m) => m.id !== id));
  }, []);

  const clearAllData = useCallback(() => {
    setSessions([]);
    setDiaryEntries([]);
    setTasks([]);
    setFlashcards([]);
    setBacklogChapters([]);
    setMistakes([]);
    setSettings({
      ...DEFAULT_SETTINGS,
      subjects: [...DEFAULT_SUBJECTS],
    });
    setCorruptionNotice(false);
  }, []);

  const dismissCorruptionNotice = useCallback(() => {
    setCorruptionNotice(false);
  }, []);

  const dismissUnlockedToast = useCallback(() => {
    setUnlockedToast(null);
  }, []);

  return {
    sessions: sortedSessions,
    settings,
    diaryEntries,
    tasks,
    flashcards,
    backlogChapters,
    backlogRescuePlan,
    mistakes,
    corruptionNotice,
    dismissCorruptionNotice,
    unlockedToast,
    dismissUnlockedToast,
    lastSevenDaysSessions,
    weeklyProgress,
    subjectBreakdown,
    weakestSubject,
    dailyTrend7,
    dailyTrend14,
    revisionPriorities,
    alerts,
    weekOverWeek,
    streaks,
    todayPlan,
    recoveryPlan,
    challenges,
    achievements,
    sprintScores,
    weeklyStandings,
    allTimeStandings,
    schoolStandings,
    addSession,
    updateSession,
    deleteSession,
    updateWeeklyGoal,
    updateProfile,
    addSubject,
    removeSubject,
    resetSubjects,
    updateExamCountdown,
    addTask,
    toggleTask,
    updateTaskStatus,
    deleteTask,
    addDiaryEntry,
    deleteDiaryEntry,
    addFlashcard,
    reviewFlashcardById,
    deleteFlashcard,
    addBacklogChapter,
    toggleBacklogChapter,
    logBacklogProgress,
    deleteBacklogChapter,
    addMistake,
    toggleMistakeMastered,
    deleteMistake,
    clearAllData,
  };
}
