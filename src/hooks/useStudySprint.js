import { useCallback, useEffect, useMemo, useState } from 'react';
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
import {
  createSampleSessions,
  createSessionId,
  DEFAULT_SETTINGS,
  DEFAULT_SUBJECTS,
  loadSessions,
  loadSettings,
  saveSessions,
  saveSettings,
} from '../services/storage';
import { getTodayISO } from '../utils/dates';

export function useStudySprint() {
  const initialSessions = useMemo(() => loadSessions(), []);
  const initialSettings = useMemo(() => loadSettings(), []);

  const [sessions, setSessions] = useState(initialSessions.sessions);
  const [settings, setSettings] = useState(initialSettings.settings);
  const [corruptionNotice, setCorruptionNotice] = useState(
    initialSessions.recoveredFromCorruption || initialSettings.recoveredFromCorruption
  );

  useEffect(() => {
    saveSessions(sessions);
  }, [sessions]);

  useEffect(() => {
    saveSettings(settings);
  }, [settings]);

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

  const loadSampleData = useCallback(() => {
    const sample = createSampleSessions(getTodayISO());
    setSessions(sortSessionsNewestFirst(sample));
    setCorruptionNotice(false);
  }, []);

  const clearAllData = useCallback(() => {
    setSessions([]);
    setSettings({
      ...DEFAULT_SETTINGS,
      subjects: [...DEFAULT_SUBJECTS],
    });
    setCorruptionNotice(false);
  }, []);

  const dismissCorruptionNotice = useCallback(() => {
    setCorruptionNotice(false);
  }, []);

  return {
    sessions: sortedSessions,
    settings,
    corruptionNotice,
    dismissCorruptionNotice,
    lastSevenDaysSessions,
    weeklyProgress,
    subjectBreakdown,
    weakestSubject,
    dailyTrend7,
    dailyTrend14,
    revisionPriorities,
    alerts,
    addSession,
    updateSession,
    deleteSession,
    updateWeeklyGoal,
    addSubject,
    removeSubject,
    resetSubjects,
    updateExamCountdown,
    loadSampleData,
    clearAllData,
  };
}
