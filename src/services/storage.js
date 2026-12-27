import { parseLocalDate } from '../utils/dates.js';

export function getStorageKeys(userId) {
  const safeId = userId || 'default';
  return {
    sessionsKey: `studysprint_sessions_${safeId}`,
    settingsKey: `studysprint_settings_${safeId}`,
    diaryKey: `studysprint_diary_${safeId}`,
    tasksKey: `studysprint_tasks_${safeId}`,
    backlogKey: `studysprint_backlog_${safeId}`,
    mistakesKey: `studysprint_mistakes_${safeId}`,
    pendingSyncKey: `studysprint_pending_sync_${safeId}`,
  };
}

export function loadPendingStudySync(userId) {
  try {
    const fields = JSON.parse(window.localStorage.getItem(getStorageKeys(userId).pendingSyncKey));
    return Array.isArray(fields) ? fields : [];
  } catch {
    return [];
  }
}

export function savePendingStudySync(userId, fields) {
  try {
    const { pendingSyncKey } = getStorageKeys(userId);
    if (fields.length) window.localStorage.setItem(pendingSyncKey, JSON.stringify(fields));
    else window.localStorage.removeItem(pendingSyncKey);
  } catch {
    return;
  }
}

export function getStudyDataChanges({ data, baseline }) {
  return Object.fromEntries(Object.entries(data).filter(([field, value]) => value !== baseline[field]));
}

function sameStudyValue(a, b) {
  if (a === b) return true;
  if (!a || !b || typeof a !== 'object' || typeof b !== 'object' || Array.isArray(a) !== Array.isArray(b)) return false;
  const keys = Object.keys(a);
  return keys.length === Object.keys(b).length && keys.every((key) => Object.hasOwn(b, key) && sameStudyValue(a[key], b[key]));
}

export function mergeStudyDataChanges(remote, baseline, changes) {
  const merged = {};
  for (const [field, local] of Object.entries(changes)) {
    const previous = baseline[field];
    const current = remote[field];
    if (Array.isArray(local) && Array.isArray(previous) && Array.isArray(current)) {
      const before = new Map(previous.map((item) => [item.id, item]));
      const after = new Map(local.map((item) => [item.id, item]));
      const modified = new Map(local.filter((item) => !sameStudyValue(before.get(item.id), item)).map((item) => [item.id, item]));
      const remoteIds = new Set(current.map((item) => item.id));
      merged[field] = [
        ...local.filter((item) => modified.has(item.id) && !remoteIds.has(item.id)),
        ...current.filter((item) => !before.has(item.id) || after.has(item.id)).map((item) => modified.get(item.id) || item),
      ];
    } else if (field === 'settings' && previous && current) {
      const changedSettings = Object.fromEntries(Object.entries(local).filter(([key, value]) => !sameStudyValue(value, previous[key])));
      merged[field] = { ...current, ...changedSettings };
    } else {
      merged[field] = local;
    }
  }
  return merged;
}

export function reconcileStudyData(state, remote) {
  if (remote === null) {
    return state.cloudReady ? state : { ...state, bootstrapping: true, cloudReady: true };
  }

  const data = { ...state.data };
  const baseline = { ...state.baseline };
  for (const field of Object.keys(data)) {
    const value = remote[field];
    if (data[field] !== baseline[field]) continue;
    if (field === 'settings') {
      if (!value || typeof value !== 'object' || Array.isArray(value)) continue;
      data[field] = { ...data[field], ...value };
    } else {
      if (!Array.isArray(value)) continue;
      data[field] = value;
    }
    baseline[field] = data[field];
  }
  return { data, baseline, cloudReady: true, bootstrapping: false };
}

export const DEFAULT_SUBJECTS = [
  'Mathematics',
  'Physics',
  'Chemistry',
  'Biology',
  'Science',
  'History',
  'Geography',
  'Political Science / Civics',
  'Social Science',
  'Economics',
  'English',
  'Hindi',
  'Computer Science',
  'Artificial Intelligence',
  'Accountancy',
  'Business Studies',
  'Psychology',
  'Other',
];

export const PREFERRED_TIMES = ['morning', 'afternoon', 'evening', 'night'];
export const STUDY_GOALS = ['exams', 'consistency', 'catchup', 'deep'];

export const DEFAULT_SETTINGS = {
  schemaVersion: 4,
  studentName: 'Student',
  schoolName: '',
  academicTrack: 'Class 9–10 (Boards)',
  onboardingCompleted: false,
  weeklyGoalHours: 14,
  dailyStudyMinutes: 90,
  preferredTime: 'evening',
  studyGoal: 'exams',
  weakSubjects: [],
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

export function createSessionId() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `ss_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
}

export function loadSessions(userId) {
  const { sessionsKey } = getStorageKeys(userId);
  try {
    const raw = window.localStorage.getItem(sessionsKey);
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
    return { sessions: valid, recoveredFromCorruption: valid.length !== parsed.length };
  } catch {
    return { sessions: [], recoveredFromCorruption: true };
  }
}

export function saveSessions(sessions, userId) {
  const { sessionsKey } = getStorageKeys(userId);
  try {
    window.localStorage.setItem(sessionsKey, JSON.stringify(sessions));
    return true;
  } catch {
    return false;
  }
}

export function loadSettings(userId) {
  const { settingsKey } = getStorageKeys(userId);
  try {
    const raw = window.localStorage.getItem(settingsKey);
    if (raw === null || raw === '') {
      return {
        settings: { ...DEFAULT_SETTINGS, subjects: [...DEFAULT_SUBJECTS], weakSubjects: [] },
        recoveredFromCorruption: false,
      };
    }
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return {
        settings: { ...DEFAULT_SETTINGS, subjects: [...DEFAULT_SUBJECTS], weakSubjects: [] },
        recoveredFromCorruption: true,
      };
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

    const weakSubjects = Array.isArray(parsed.weakSubjects)
      ? Array.from(
          new Set(
            parsed.weakSubjects
              .filter((s) => typeof s === 'string' && s.trim().length > 0)
              .map((s) => s.trim())
              .filter((s) => subjects.includes(s))
          )
        )
      : [];

    const dailyStudyMinutes =
      typeof parsed.dailyStudyMinutes === 'number' &&
      Number.isFinite(parsed.dailyStudyMinutes) &&
      parsed.dailyStudyMinutes >= 20 &&
      parsed.dailyStudyMinutes <= 480
        ? Math.round(parsed.dailyStudyMinutes)
        : Math.max(30, Math.min(240, Math.round((goal * 60) / 7 / 15) * 15));

    const preferredTime = PREFERRED_TIMES.includes(parsed.preferredTime)
      ? parsed.preferredTime
      : DEFAULT_SETTINGS.preferredTime;

    const studyGoal = STUDY_GOALS.includes(parsed.studyGoal)
      ? parsed.studyGoal
      : DEFAULT_SETTINGS.studyGoal;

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
      typeof parsed.schoolName === 'string'
        ? parsed.schoolName.trim().slice(0, 50)
        : '';

    const academicTrack =
      typeof parsed.academicTrack === 'string' && parsed.academicTrack.trim()
        ? parsed.academicTrack.trim()
        : DEFAULT_SETTINGS.academicTrack;

    return {
      settings: {
        schemaVersion: 4,
        studentName,
        schoolName,
        academicTrack,
        onboardingCompleted: Boolean(parsed.onboardingCompleted),
        weeklyGoalHours: goal,
        dailyStudyMinutes,
        preferredTime,
        studyGoal,
        weakSubjects,
        subjects,
        examCountdown: {
          title: examTitle,
          date: examDate,
        },
      },
      recoveredFromCorruption: false,
    };
  } catch {
    return {
      settings: { ...DEFAULT_SETTINGS, subjects: [...DEFAULT_SUBJECTS], weakSubjects: [] },
      recoveredFromCorruption: true,
    };
  }
}

export function saveSettings(settings, userId) {
  const { settingsKey } = getStorageKeys(userId);
  try {
    window.localStorage.setItem(settingsKey, JSON.stringify(settings));
    return true;
  } catch {
    return false;
  }
}

export function loadDiaryEntries(userId) {
  const { diaryKey } = getStorageKeys(userId);
  try {
    const raw = window.localStorage.getItem(diaryKey);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveDiaryEntries(entries, userId) {
  const { diaryKey } = getStorageKeys(userId);
  try {
    window.localStorage.setItem(diaryKey, JSON.stringify(entries));
    return true;
  } catch {
    return false;
  }
}

export function loadTasks(userId) {
  const { tasksKey } = getStorageKeys(userId);
  try {
    const raw = window.localStorage.getItem(tasksKey);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveTasks(tasks, userId) {
  const { tasksKey } = getStorageKeys(userId);
  try {
    window.localStorage.setItem(tasksKey, JSON.stringify(tasks));
    return true;
  } catch {
    return false;
  }
}
