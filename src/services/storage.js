import { addDaysISO, getTodayISO, parseLocalDate } from '../utils/dates.js';

export const SESSIONS_STORAGE_KEY = 'studysprint_sessions_v1';
export const SETTINGS_STORAGE_KEY = 'studysprint_settings_v1';

export const DEFAULT_SUBJECTS = [
  'Mathematics',
  'Science',
  'English',
  'Social Science',
  'Hindi',
  'Artificial Intelligence',
  'Other',
];

export const DEFAULT_SETTINGS = {
  schemaVersion: 2,
  studentName: 'Alex Morgan',
  schoolName: 'Summit Prep',
  weeklyGoalHours: 14,
  subjects: [...DEFAULT_SUBJECTS],
  examCountdown: {
    title: '',
    date: '',
  },
};

function isValidStoredSession(item) {
  if (!item || typeof item !== 'object') return false;
  if (typeof item.id !== 'string' || !item.id.trim()) return false;
  if (!parseLocalDate(item.date)) return false;
  if (typeof item.subject !== 'string' || !item.subject.trim()) return false;
  if (typeof item.topic !== 'string' || !item.topic.trim()) return false;
  if (typeof item.minutes !== 'number' || !Number.isFinite(item.minutes) || item.minutes <= 0) {
    return false;
  }
  if (
    typeof item.confidence !== 'number' ||
    !Number.isInteger(item.confidence) ||
    item.confidence < 1 ||
    item.confidence > 5
  ) {
    return false;
  }
  return true;
}

/**
 * Generates a unique local session ID.
 */
export function createSessionId() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `ss_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
}

/**
 * Loads sessions from localStorage, recovering gracefully from empty or corrupted storage.
 */
export function loadSessions() {
  try {
    const raw = window.localStorage.getItem(SESSIONS_STORAGE_KEY);
    if (raw === null || raw === '') {
      return { sessions: [], recoveredFromCorruption: false };
    }
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return { sessions: [], recoveredFromCorruption: true };
    }
    const valid = parsed.filter(isValidStoredSession).map((item) => ({
      id: item.id,
      date: item.date,
      subject: item.subject.trim(),
      topic: item.topic.trim(),
      minutes: Math.round(item.minutes),
      confidence: item.confidence,
      createdAt: typeof item.createdAt === 'string' ? item.createdAt : new Date().toISOString(),
      updatedAt: typeof item.updatedAt === 'string' ? item.updatedAt : new Date().toISOString(),
    }));
    const recoveredFromCorruption = valid.length !== parsed.length;
    return { sessions: valid, recoveredFromCorruption };
  } catch {
    return { sessions: [], recoveredFromCorruption: true };
  }
}

/**
 * Persists sessions array to localStorage.
 */
export function saveSessions(sessions) {
  try {
    window.localStorage.setItem(SESSIONS_STORAGE_KEY, JSON.stringify(sessions));
    return true;
  } catch {
    return false;
  }
}

/**
 * Loads settings from localStorage with fallback defaults for missing or corrupted fields.
 */
export function loadSettings() {
  try {
    const raw = window.localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (raw === null || raw === '') {
      return { settings: { ...DEFAULT_SETTINGS, subjects: [...DEFAULT_SUBJECTS] }, recoveredFromCorruption: false };
    }
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return { settings: { ...DEFAULT_SETTINGS, subjects: [...DEFAULT_SUBJECTS] }, recoveredFromCorruption: true };
    }

    const goal =
      typeof parsed.weeklyGoalHours === 'number' &&
      Number.isFinite(parsed.weeklyGoalHours) &&
      parsed.weeklyGoalHours >= 1 &&
      parsed.weeklyGoalHours <= 100
        ? parsed.weeklyGoalHours
        : DEFAULT_SETTINGS.weeklyGoalHours;

    const subjects =
      Array.isArray(parsed.subjects) &&
      parsed.subjects.filter((s) => typeof s === 'string' && s.trim().length > 0).length > 0
        ? Array.from(new Set(parsed.subjects.map((s) => s.trim()).filter(Boolean)))
        : [...DEFAULT_SUBJECTS];

    const examTitle =
      parsed.examCountdown && typeof parsed.examCountdown.title === 'string'
        ? parsed.examCountdown.title
        : '';
    const examDate =
      parsed.examCountdown && parseLocalDate(parsed.examCountdown.date)
        ? parsed.examCountdown.date
        : '';

    const studentName =
      typeof parsed.studentName === 'string' && parsed.studentName.trim()
        ? parsed.studentName.trim().slice(0, 40)
        : DEFAULT_SETTINGS.studentName;

    const schoolName =
      typeof parsed.schoolName === 'string' && parsed.schoolName.trim()
        ? parsed.schoolName.trim().slice(0, 50)
        : DEFAULT_SETTINGS.schoolName;

    return {
      settings: {
        schemaVersion: 2,
        studentName,
        schoolName,
        weeklyGoalHours: goal,
        subjects,
        examCountdown: {
          title: examTitle,
          date: examDate,
        },
      },
      recoveredFromCorruption: false,
    };
  } catch {
    return { settings: { ...DEFAULT_SETTINGS, subjects: [...DEFAULT_SUBJECTS] }, recoveredFromCorruption: true };
  }
}

/**
 * Persists settings to localStorage.
 */
export function saveSettings(settings) {
  try {
    window.localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
    return true;
  } catch {
    return false;
  }
}

/**
 * Builds deterministic fictional sample sessions anchored to the user's current local date.
 */
export function createSampleSessions(referenceISO = getTodayISO()) {
  const now = new Date().toISOString();
  const samples = [
    { offset: 0, subject: 'Mathematics', topic: 'Quadratic Equations & Discriminants', minutes: 75, confidence: 4 },
    { offset: 0, subject: 'Artificial Intelligence', topic: 'Decision Trees & Entropy Basics', minutes: 50, confidence: 5 },
    { offset: -1, subject: 'English', topic: 'Analytical Paragraph Writing Practice', minutes: 45, confidence: 4 },
    { offset: -2, subject: 'Social Science', topic: 'Print Culture and Modern World Notes', minutes: 60, confidence: 3 },
    { offset: -2, subject: 'Mathematics', topic: 'Trigonometric Identities Timed Set', minutes: 55, confidence: 3 },
    { offset: -4, subject: 'Science', topic: 'Carbon Compounds & Functional Groups', minutes: 65, confidence: 2 },
    { offset: -5, subject: 'Hindi', topic: 'Grammar — Vakya Bhed Exercises', minutes: 40, confidence: 3 },
    { offset: -6, subject: 'Artificial Intelligence', topic: 'Confusion Matrix & Model Evaluation', minutes: 50, confidence: 4 },
    { offset: -8, subject: 'Science', topic: 'Refraction Through Lenses Numericals', minutes: 50, confidence: 2 },
  ];

  return samples.map((entry, idx) => ({
    id: `sample_${idx + 1}_${Date.now()}`,
    date: addDaysISO(referenceISO, entry.offset),
    subject: entry.subject,
    topic: entry.topic,
    minutes: entry.minutes,
    confidence: entry.confidence,
    createdAt: now,
    updatedAt: now,
  }));
}
