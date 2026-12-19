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
import {
  readStudyData,
  removeLeaderboardEntry,
  saveLeaderboardEntry,
  saveStudyData,
  watchLeaderboard,
  watchStudyData,
} from '../services/cloudSync';
import { db } from '../services/firebase';
import { getTodayISO } from '../utils/dates';

export function useStudySprint(activeUser = null) {
  const userId = activeUser?.id || 'default';

  const [sessions, setSessions] = useState(() => loadSessions(userId).sessions);
  const [settings, setSettings] = useState(() => loadSettings(userId).settings);
  const [diaryEntries, setDiaryEntries] = useState(() => loadDiaryEntries(userId));
  const [tasks, setTasks] = useState(() => loadTasks(userId));
  const [flashcards, setFlashcards] = useState(() => loadFlashcards(userId));
  const [corruptionNotice, setCorruptionNotice] = useState(() => {
    const s = loadSessions(userId);
    const st = loadSettings(userId);
    return s.recoveredFromCorruption || st.recoveredFromCorruption;
  });
  const [unlockedToast, setUnlockedToast] = useState(null);
  const [syncNotice, setSyncNotice] = useState('');
  const [registeredUsers, setRegisteredUsers] = useState([]);
  const [cloudReady, setCloudReady] = useState(false);
  const [localReadyUserId, setLocalReadyUserId] = useState(userId);
  const lastSyncedDataRef = useRef(null);
  const localDataReady = localReadyUserId === userId;

  // Reload isolated storage whenever the active account changes
  useEffect(() => {
    setLocalReadyUserId(null);
    const loadedSessions = loadSessions(userId);
    const loadedSettings = loadSettings(userId);
    setSessions(loadedSessions.sessions);
    setDiaryEntries(loadDiaryEntries(userId));
    setTasks(loadTasks(userId));
    setFlashcards(loadFlashcards(userId));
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
    setLocalReadyUserId(userId);
  }, [userId, activeUser]);

  useEffect(() => {
    let cancelled = false;
    let unsubscribe = () => {};
    lastSyncedDataRef.current = null;

    if (!activeUser || !db) {
      setCloudReady(false);
      setSyncNotice('');
      return undefined;
    }

    setCloudReady(false);
    setSyncNotice('');

    const readLocalData = () => ({
      sessions: loadSessions(userId).sessions,
      settings: {
        ...loadSettings(userId).settings,
        studentName: activeUser.name || loadSettings(userId).settings.studentName,
      },
      diaryEntries: loadDiaryEntries(userId),
      tasks: loadTasks(userId),
      flashcards: loadFlashcards(userId),
    });

    const normalizeRemoteData = (remoteData) => {
      return {
        sessions: Array.isArray(remoteData.sessions) ? remoteData.sessions : [],
        settings:
          remoteData.settings && typeof remoteData.settings === 'object'
            ? remoteData.settings
            : DEFAULT_SETTINGS,
        diaryEntries: Array.isArray(remoteData.diaryEntries) ? remoteData.diaryEntries : [],
        tasks: Array.isArray(remoteData.tasks) ? remoteData.tasks : [],
        flashcards: Array.isArray(remoteData.flashcards) ? remoteData.flashcards : [],
      };
    };

    const applyRemoteData = (remoteData) => {
      const data = normalizeRemoteData(remoteData);
      saveSessions(data.sessions, userId);
      saveSettings(data.settings, userId);
      saveDiaryEntries(data.diaryEntries, userId);
      saveTasks(data.tasks, userId);
      saveFlashcards(data.flashcards, userId);
      setSessions(loadSessions(userId).sessions);
      setSettings(loadSettings(userId).settings);
      setDiaryEntries(loadDiaryEntries(userId));
      setTasks(loadTasks(userId));
      setFlashcards(loadFlashcards(userId));
    };

    const startSync = async () => {
      try {
        const remoteData = await readStudyData(userId);
        if (cancelled) return;

        if (remoteData) {
          lastSyncedDataRef.current = JSON.stringify(normalizeRemoteData(remoteData));
          applyRemoteData(remoteData);
        } else {
          const localData = readLocalData();
          await saveStudyData(userId, localData);
          if (cancelled) return;
          lastSyncedDataRef.current = JSON.stringify(localData);
        }

        setCloudReady(true);
        unsubscribe = watchStudyData(
          userId,
          (updatedData) => {
            const serialized = JSON.stringify(normalizeRemoteData(updatedData));
            if (serialized === lastSyncedDataRef.current) return;
            lastSyncedDataRef.current = serialized;
            applyRemoteData(updatedData);
          },
          () => setSyncNotice('Cloud sync paused. Your saved data remains available on this device.')
        );
      } catch {
        if (cancelled) return;
        setSyncNotice('Cloud sync is unavailable. Your saved data remains on this device for now.');
      }
    };

    startSync();
    return () => {
      cancelled = true;
      unsubscribe();
    };
  }, [userId, activeUser]);

  useEffect(() => {
    if (!activeUser || !cloudReady) return undefined;
    if (localReadyUserId !== userId) return undefined;
    const data = { sessions, settings, diaryEntries, tasks, flashcards };
    const serialized = JSON.stringify(data);
    if (serialized === lastSyncedDataRef.current) return undefined;

    const timeout = window.setTimeout(() => {
      saveStudyData(userId, data)
        .then(() => {
          lastSyncedDataRef.current = serialized;
          setSyncNotice('');
        })
        .catch(() => {
          setSyncNotice('Could not sync your latest changes. They are still saved on this device.');
        });
    }, 500);

    return () => window.clearTimeout(timeout);
  }, [
    activeUser,
    cloudReady,
    localReadyUserId,
    userId,
    sessions,
    settings,
    diaryEntries,
    tasks,
    flashcards,
  ]);

  useEffect(() => {
    if (!activeUser) {
      setRegisteredUsers([]);
      return undefined;
    }
    return watchLeaderboard(
      setRegisteredUsers,
      () => setSyncNotice('Could not load the shared leaderboard right now.')
    );
  }, [activeUser]);

  useEffect(() => {
    if (localReadyUserId !== userId) return;
    saveSessions(sessions, userId);
    saveSettings(settings, userId);
    saveDiaryEntries(diaryEntries, userId);
    saveTasks(tasks, userId);
    saveFlashcards(flashcards, userId);
  }, [localReadyUserId, userId, sessions, settings, diaryEntries, tasks, flashcards]);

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

  useEffect(() => {
    if (!activeUser || !cloudReady || !localDataReady) return;
    const publish = settings.shareOnLeaderboard
      ? saveLeaderboardEntry(activeUser.id, {
          name: settings.studentName || activeUser.name,
          school: settings.schoolName || 'Independent',
          weeklyXP: sprintScores.weeklyXP,
          allTimeXP: sprintScores.allTimeXP,
          weeklyMinutes: weeklyProgress.totalMinutes,
          streakDays: streaks.currentStreak,
        })
      : removeLeaderboardEntry(activeUser.id);
    publish.catch(() => {
      setSyncNotice('Could not update your leaderboard privacy setting.');
    });
  }, [
    activeUser,
    cloudReady,
    localDataReady,
    userId,
    settings.shareOnLeaderboard,
    settings.studentName,
    settings.schoolName,
    sprintScores.weeklyXP,
    sprintScores.allTimeXP,
    weeklyProgress.totalMinutes,
    streaks.currentStreak,
  ]);

  const weeklyStandings = useMemo(
    () =>
      buildCompetitionStandings({
        registeredUsers,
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
      registeredUsers,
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
        registeredUsers,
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
      registeredUsers,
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

  const clearAllData = useCallback(() => {
    setSessions([]);
    setDiaryEntries([]);
    setTasks([]);
    setFlashcards([]);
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
    localDataReady,
    diaryEntries,
    tasks,
    flashcards,
    corruptionNotice,
    syncNotice,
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
    clearAllData,
  };
}
