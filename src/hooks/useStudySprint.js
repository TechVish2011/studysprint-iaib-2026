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
import { buildCompetitionStandings, buildLeaderboardEntry, buildSchoolStandings } from '../services/competition';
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
  getStudyDataChanges,
  loadDiaryEntries,
  loadPendingStudySync,
  loadSessions,
  loadSettings,
  loadTasks,
  reconcileStudyData,
  saveDiaryEntries,
  savePendingStudySync,
  saveSessions,
  saveSettings,
  saveTasks,
} from '../services/storage';
import {
  removeLeaderboardEntry,
  saveLeaderboardEntry,
  saveStudyData,
  updateLeaderboardEntry,
  watchLeaderboard,
  watchStudyData,
} from '../services/cloudSync';
import { db } from '../services/firebase';
import { getTodayISO } from '../utils/dates';

function updateField(setStudy, field, update) {
  setStudy((state) => {
    const previous = state.data[field];
    const value = typeof update === 'function' ? update(previous) : update;
    return value === previous ? state : { ...state, data: { ...state.data, [field]: value } };
  });
}

export function useStudySprint(activeUser, shareOnSignup) {
  const userId = activeUser.id;

  const [initialState] = useState(() => {
    const storedSessions = loadSessions(userId);
    const storedSettings = loadSettings(userId);
    const { studentName } = storedSettings.settings;
    const data = {
      sessions: storedSessions.sessions,
      settings: {
        ...storedSettings.settings,
        studentName: studentName === DEFAULT_SETTINGS.studentName ? activeUser.name || studentName : studentName,
      },
      diaryEntries: loadDiaryEntries(userId),
      tasks: loadTasks(userId),
      flashcards: loadFlashcards(userId),
      backlogChapters: loadBacklog(userId),
      mistakes: loadMistakes(userId),
    };
    const pendingFields = loadPendingStudySync(userId);
    return {
      data,
      baseline: Object.fromEntries(Object.entries(data).filter(([field]) => !pendingFields.includes(field))),
      cloudReady: false,
      recoveredFromCorruption: storedSessions.recoveredFromCorruption || storedSettings.recoveredFromCorruption,
    };
  });
  const [study, setStudy] = useState(initialState);
  const { sessions, settings, diaryEntries, tasks, flashcards, backlogChapters, mistakes } = study.data;
  const [corruptionNotice, setCorruptionNotice] = useState(initialState.recoveredFromCorruption);
  const [unlockedToast, setUnlockedToast] = useState(null);
  const [syncNotice, setSyncNotice] = useState('');
  const [leaderboard, setLeaderboard] = useState({ entries: [], status: db ? 'loading' : 'unavailable' });
  const [sharingBusy, setSharingBusy] = useState(false);
  const [sharingError, setSharingError] = useState('');
  const [connected, setConnected] = useState(false);
  const listenerRef = useRef(null);
  const writeRef = useRef(null);
  const failedWriteRef = useRef(null);
  const changes = useMemo(() => getStudyDataChanges(study), [study]);
  const cloudReady = study.cloudReady && connected;
  const accountName = activeUser.name;

  useEffect(() => {
    if (!accountName || accountName === DEFAULT_SETTINGS.studentName) return;
    updateField(setStudy, 'settings', (previous) => previous.studentName === DEFAULT_SETTINGS.studentName
      ? { ...previous, studentName: accountName }
      : previous);
  }, [accountName]);

  useEffect(() => {
    if (!db) return undefined;
    const listener = {};
    listenerRef.current = listener;
    const stopStudy = watchStudyData(userId, (remote) => {
      if (listenerRef.current !== listener) return;
      setConnected(remote !== undefined);
      if (remote === undefined) {
        failedWriteRef.current = null;
        setSyncNotice('Cloud sync is offline. Changes are saved on this device.');
        return;
      }
      if (!failedWriteRef.current) setSyncNotice('');
      if (writeRef.current) writeRef.current.remote = remote;
      else setStudy((state) => reconcileStudyData(state, remote));
    }, () => {
      setConnected(false);
      setSyncNotice('Cloud sync paused. Changes are saved on this device.');
    });
    const stopLeaderboard = watchLeaderboard((entries) => {
      if (listenerRef.current !== listener) return;
      if (entries) setLeaderboard({ entries, status: 'ready' });
      else setLeaderboard((previous) => ({ ...previous, status: 'offline' }));
    }, () => {
      if (listenerRef.current === listener) setLeaderboard({ entries: [], status: 'unavailable' });
    });
    return () => {
      listenerRef.current = null;
      writeRef.current = null;
      failedWriteRef.current = null;
      stopStudy();
      stopLeaderboard();
    };
  }, [userId]);

  useEffect(() => {
    const fields = Object.keys(changes);
    const failed = failedWriteRef.current;
    if (!cloudReady || writeRef.current || (!fields.length && !study.bootstrapping) || (
      failed && fields.length === Object.keys(failed).length && fields.every((field) => changes[field] === failed[field])
    )) return undefined;
    const timer = setTimeout(async () => {
      const write = {};
      writeRef.current = write;
      let committed;
      try {
        committed = await saveStudyData(userId, changes, study.baseline, study.bootstrapping ? study.data : null);
      } catch {
        committed = undefined;
      }
      if (writeRef.current !== write) return;
      writeRef.current = null;
      failedWriteRef.current = committed ? null : changes;
      if (!committed) setSyncNotice('Could not sync latest changes to cloud. Saved locally.');
      else if (failed) setSyncNotice('');
      setStudy((state) => {
        const next = committed
          ? { ...state, baseline: { ...state.baseline, ...changes } }
          : { ...state };
        const remote = write.remote && (!committed || write.remote.updatedAt >= committed.updatedAt)
          ? write.remote : committed;
        if (remote) return reconcileStudyData(next, remote);
        return write.remote === null ? reconcileStudyData(next, null) : next;
      });
    }, 400);
    return () => clearTimeout(timer);
  }, [userId, cloudReady, changes, study.baseline, study.bootstrapping, study.data]);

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

  useEffect(() => {
    if (db) savePendingStudySync(userId, Object.keys(changes));
  }, [changes, userId]);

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

  const { entries, status: leaderboardStatus } = leaderboard;
  const weeklyStandings = useMemo(() => buildCompetitionStandings({ userId, entries }), [userId, entries]);
  const allTimeStandings = useMemo(
    () => buildCompetitionStandings({ userId, entries, mode: 'alltime' }),
    [userId, entries]
  );
  const publishedEntry = entries.find((entry) => entry.id === userId);
  const profileName = settings.studentName?.trim() || activeUser.name;
  const leaderboardEntry = useMemo(() => buildLeaderboardEntry({
    name: profileName,
    school: settings.schoolName,
    weeklyXP: sprintScores.weeklyXP,
    allTimeXP: sprintScores.allTimeXP,
    weeklyMinutes: weeklyProgress.totalMinutes,
    streakDays: streaks.currentStreak,
  }), [profileName, settings.schoolName, sprintScores.weeklyXP, sprintScores.allTimeXP, weeklyProgress.totalMinutes, streaks.currentStreak]);
  const leaderboardReady = leaderboardStatus === 'ready';
  const canPublish = leaderboardReady && cloudReady && !study.bootstrapping && !changes.sessions && !changes.settings;

  const signupSharingAttempted = useRef(false);
  const setLeaderboardSharing = useCallback(async (share) => {
    if (sharingBusy || !leaderboardReady || (share && !canPublish)) return;
    setSharingBusy(true);
    setSharingError('');
    try {
      if (share) await saveLeaderboardEntry(userId, leaderboardEntry);
      else await removeLeaderboardEntry(userId);
    } catch {
      setSharingError(share ? 'Could not share your profile. Try again.' : 'Could not remove your profile. It may still be visible; try again.');
    } finally {
      setSharingBusy(false);
    }
  }, [sharingBusy, leaderboardReady, canPublish, userId, leaderboardEntry]);

  useEffect(() => {
    if (!shareOnSignup || !canPublish || sharingBusy || signupSharingAttempted.current) return;
    signupSharingAttempted.current = true;
    if (!publishedEntry) void setLeaderboardSharing(true);
  }, [shareOnSignup, canPublish, sharingBusy, publishedEntry, setLeaderboardSharing]);

  useEffect(() => {
    if (!canPublish || sharingBusy || !publishedEntry || !Object.entries(leaderboardEntry).some(
      ([field, value]) => publishedEntry[field] !== value
    )) return;
    updateLeaderboardEntry(userId, leaderboardEntry).catch((error) => {
      if (error?.code !== 'not-found') setSharingError('Could not refresh your shared score.');
    });
  }, [canPublish, sharingBusy, publishedEntry, leaderboardEntry, userId]);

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
    updateField(setStudy, 'sessions',
 (prev) => sortSessionsNewestFirst([newSession, ...prev]));
    return newSession;
  }, []);

  const updateSession = useCallback((id, cleanedInput) => {
    const now = new Date().toISOString();
    updateField(setStudy, 'sessions',
 (prev) =>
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
    updateField(setStudy, 'sessions',
 (prev) => prev.filter((session) => session.id !== id));
  }, []);

  const updateWeeklyGoal = useCallback((weeklyGoalHours) => {
    updateField(setStudy, 'settings', (prev) => ({
      ...prev,
      weeklyGoalHours,
    }));
  }, []);

  const updateProfile = useCallback((profilePatch) => {
    updateField(setStudy, 'settings', (prev) => ({
      ...prev,
      ...profilePatch,
    }));
  }, []);

  const addSubject = useCallback((subjectName) => {
    updateField(setStudy, 'settings', (prev) => ({
      ...prev,
      subjects: [...prev.subjects, subjectName],
    }));
  }, []);

  const removeSubject = useCallback((subjectName) => {
    updateField(setStudy, 'settings', (prev) => ({
      ...prev,
      subjects: prev.subjects.filter((s) => s !== subjectName),
    }));
  }, []);

  const resetSubjects = useCallback(() => {
    updateField(setStudy, 'settings', (prev) => ({
      ...prev,
      subjects: [...DEFAULT_SUBJECTS],
    }));
  }, []);

  const updateExamCountdown = useCallback((examCountdown) => {
    updateField(setStudy, 'settings', (prev) => ({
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
    updateField(setStudy, 'tasks',
 (prev) => [newTask, ...prev]);
  }, []);

  const toggleTask = useCallback((id) => {
    updateField(setStudy, 'tasks',
 (prev) =>
      prev.map((t) => (t.id === id ? { ...t, completed: !t.completed } : t))
    );
  }, []);

  const deleteTask = useCallback((id) => {
    updateField(setStudy, 'tasks',
 (prev) => prev.filter((t) => t.id !== id));
  }, []);

  const addDiaryEntry = useCallback((entryInput) => {
    const newEntry = {
      id: `dry_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      ...entryInput,
      createdAt: new Date().toISOString(),
    };
    updateField(setStudy, 'diaryEntries', (prev) => [newEntry, ...prev]);
  }, []);

  const deleteDiaryEntry = useCallback((id) => {
    updateField(setStudy, 'diaryEntries', (prev) => prev.filter((e) => e.id !== id));
  }, []);

  const addFlashcard = useCallback((cardInput) => {
    const card = createFlashcard(cardInput);
    updateField(setStudy, 'flashcards',
 (prev) => [card, ...prev]);
  }, []);

  const reviewFlashcardById = useCallback((id, quality) => {
    updateField(setStudy, 'flashcards',
 (prev) =>
      prev.map((c) => (c.id === id ? reviewFlashcard(c, quality) : c))
    );
  }, []);

  const deleteFlashcard = useCallback((id) => {
    updateField(setStudy, 'flashcards',
 (prev) => prev.filter((c) => c.id !== id));
  }, []);

  const updateTaskStatus = useCallback((id, status) => {
    updateField(setStudy, 'tasks',
 (prev) =>
      prev.map((t) =>
        t.id === id ? { ...t, status, completed: status === 'done' } : t
      )
    );
  }, []);

  const addBacklogChapter = useCallback((input) => {
    const item = createBacklogChapter(input);
    updateField(setStudy, 'backlogChapters',
 (prev) => [item, ...prev]);
  }, []);

  const toggleBacklogChapter = useCallback((id) => {
    updateField(setStudy, 'backlogChapters',
 (prev) =>
      prev.map((item) => (item.id === id ? { ...item, cleared: !item.cleared } : item))
    );
  }, []);

  const logBacklogProgress = useCallback((id, minutesAdded) => {
    updateField(setStudy, 'backlogChapters',
 (prev) =>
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
    updateField(setStudy, 'backlogChapters',
 (prev) => prev.filter((item) => item.id !== id));
  }, []);

  const addMistake = useCallback((input) => {
    const entry = createMistakeEntry(input);
    updateField(setStudy, 'mistakes',
 (prev) => [entry, ...prev]);
  }, []);

  const toggleMistakeMastered = useCallback((id) => {
    updateField(setStudy, 'mistakes',
 (prev) =>
      prev.map((m) => (m.id === id ? { ...m, mastered: !m.mastered } : m))
    );
  }, []);

  const deleteMistake = useCallback((id) => {
    updateField(setStudy, 'mistakes',
 (prev) => prev.filter((m) => m.id !== id));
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
    syncNotice,
    cloudReady,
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
    leaderboardStatus,
    sharingLeaderboard: Boolean(publishedEntry),
    canPublish,
    sharingBusy,
    sharingError,
    setLeaderboardSharing,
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
  };
}
