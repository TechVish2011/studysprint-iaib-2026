export const AUTH_USERS_KEY = 'studysprint_users_v1';
export const AUTH_CURRENT_KEY = 'studysprint_active_user_v1';

export const ACADEMIC_TRACKS = [
  {
    id: 'school-secondary',
    label: 'Class 9–10 (Boards)',
    subjects: ['Mathematics', 'Science', 'English', 'Social Science', 'Hindi', 'Artificial Intelligence', 'Other'],
    defaultGoalHours: 14,
  },
  {
    id: 'school-senior',
    label: 'Class 11–12 (Senior Secondary)',
    subjects: ['Physics', 'Chemistry', 'Mathematics', 'Biology', 'Computer Science', 'English', 'Other'],
    defaultGoalHours: 20,
  },
  {
    id: 'competitive',
    label: 'Competitive Exams (JEE / NEET / SAT)',
    subjects: ['Physics', 'Chemistry', 'Mathematics', 'Biology', 'Logical Reasoning', 'Mock Tests', 'Other'],
    defaultGoalHours: 28,
  },
  {
    id: 'university',
    label: 'University / Coding & Tech',
    subjects: ['Data Structures', 'Algorithms', 'Web Development', 'Databases', 'Mathematics', 'System Design', 'Other'],
    defaultGoalHours: 16,
  },
];

function simpleHash(str) {
  let hash = 2166136261;
  for (let i = 0; i < str.length; i += 1) {
    hash ^= str.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0).toString(16);
}

export function loadUsers() {
  try {
    const raw = window.localStorage.getItem(AUTH_USERS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveUsers(users) {
  try {
    window.localStorage.setItem(AUTH_USERS_KEY, JSON.stringify(users));
    return true;
  } catch {
    return false;
  }
}

export function getActiveUser() {
  try {
    const raw = window.localStorage.getItem(AUTH_CURRENT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed.id !== 'string') return null;
    return parsed;
  } catch {
    return null;
  }
}

export function setActiveUser(user) {
  try {
    if (!user) {
      window.localStorage.removeItem(AUTH_CURRENT_KEY);
    } else {
      window.localStorage.setItem(
        AUTH_CURRENT_KEY,
        JSON.stringify({
          id: user.id,
          name: user.name,
          email: user.email || '',
          isGuest: Boolean(user.isGuest),
        })
      );
    }
    return true;
  } catch {
    return false;
  }
}

export function registerAccount({ name, email, password }) {
  const cleanName = (name || '').trim();
  const cleanEmail = (email || '').trim().toLowerCase();
  const cleanPass = password || '';

  if (cleanName.length < 2) {
    return { ok: false, error: 'Please enter your full name (at least 2 characters).' };
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    return { ok: false, error: 'Please enter a valid email address.' };
  }
  if (cleanPass.length < 6) {
    return { ok: false, error: 'Password must be at least 6 characters.' };
  }

  const users = loadUsers();
  if (users.some((u) => u.email === cleanEmail)) {
    return { ok: false, error: 'An account with this email already exists. Please sign in.' };
  }

  const newUser = {
    id: `usr_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    name: cleanName,
    email: cleanEmail,
    passwordHash: simpleHash(cleanPass),
    createdAt: new Date().toISOString(),
  };

  saveUsers([...users, newUser]);
  setActiveUser(newUser);
  return { ok: true, user: newUser };
}

export function loginAccount({ email, password }) {
  const cleanEmail = (email || '').trim().toLowerCase();
  const cleanPass = password || '';

  if (!cleanEmail || !cleanPass) {
    return { ok: false, error: 'Email and password are required.' };
  }

  const users = loadUsers();
  const found = users.find((u) => u.email === cleanEmail);
  if (!found || found.passwordHash !== simpleHash(cleanPass)) {
    return { ok: false, error: 'Invalid email or password.' };
  }

  setActiveUser(found);
  return { ok: true, user: found };
}

export function continueAsGuest(name = 'Student') {
  const guest = {
    id: 'guest',
    name: name.trim() || 'Student',
    email: '',
    isGuest: true,
  };
  setActiveUser(guest);
  return guest;
}

export function logoutAccount() {
  setActiveUser(null);
}
