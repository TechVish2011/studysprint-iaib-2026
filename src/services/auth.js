export const AUTH_USERS_KEY = 'studysprint_users_v1';
export const AUTH_CURRENT_KEY = 'studysprint_active_user_v1';

export const ACADEMIC_TRACKS = [
  {
    id: 'school-secondary',
    label: 'Class 9–10 (Boards)',
    subjects: ['Mathematics', 'Physics', 'Chemistry', 'Biology', 'History', 'Geography', 'Political Science / Civics', 'English', 'Hindi', 'Artificial Intelligence', 'Other'],
    defaultGoalHours: 14,
  },
  {
    id: 'school-middle',
    label: 'Class 6–8 (Middle School)',
    subjects: ['Mathematics', 'Science', 'English', 'Social Science', 'Hindi', 'Sanskrit', 'Computer Science', 'Other'],
    defaultGoalHours: 10,
  },
  {
    id: 'school-senior',
    label: 'Class 11–12 (Senior Secondary)',
    subjects: ['Physics', 'Chemistry', 'Mathematics', 'Biology', 'Computer Science', 'History', 'Geography', 'Economics', 'Accountancy', 'Business Studies', 'English', 'Psychology', 'Other'],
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
    if (!parsed || typeof parsed.id !== 'string' || parsed.id === 'guest') return null;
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
          provider: user.provider || 'email',
          avatarUrl: user.avatarUrl || '',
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
    provider: 'email',
    passwordHash: simpleHash(cleanPass),
    createdAt: new Date().toISOString(),
  };

  saveUsers([...users, newUser]);
  setActiveUser(newUser);
  return { ok: true, user: newUser, isNew: true };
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
  return { ok: true, user: found, isNew: false };
}

/**
 * Parses a Google Identity Services ID token (JWT payload) and signs in or creates the local user.
 */
export function loginWithGoogleCredential(credentialJwt) {
  try {
    const parts = (credentialJwt || '').split('.');
    if (parts.length < 2) {
      return { ok: false, error: 'Invalid Google credential token.' };
    }
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const jsonPayload = decodeURIComponent(
      atob(base64)
        .split('')
        .map((c) => `%${(`00${c.charCodeAt(0).toString(16)}`).slice(-2)}`)
        .join('')
    );
    const profile = JSON.parse(jsonPayload);
    const cleanEmail = (profile.email || '').trim().toLowerCase();
    const cleanName = (profile.name || cleanEmail.split('@')[0] || 'Student').trim();
    if (!cleanEmail) {
      return { ok: false, error: 'Google account did not return an email address.' };
    }

    const users = loadUsers();
    let existing = users.find((u) => u.email === cleanEmail);
    let isNew = false;

    if (!existing) {
      isNew = true;
      existing = {
        id: `usr_g_${profile.sub || Date.now()}`,
        name: cleanName,
        email: cleanEmail,
        provider: 'google',
        avatarUrl: profile.picture || '',
        createdAt: new Date().toISOString(),
      };
      saveUsers([...users, existing]);
    } else {
      existing = {
        ...existing,
        name: cleanName,
        avatarUrl: profile.picture || existing.avatarUrl || '',
      };
      saveUsers(users.map((u) => (u.id === existing.id ? existing : u)));
    }

    setActiveUser(existing);
    return { ok: true, user: existing, isNew };
  } catch {
    return { ok: false, error: 'Failed to verify Google sign-in response.' };
  }
}

export function logoutAccount() {
  setActiveUser(null);
}
