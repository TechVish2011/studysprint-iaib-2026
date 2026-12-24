import {
  createUserWithEmailAndPassword,
  GoogleAuthProvider,
  getAdditionalUserInfo,
  onAuthStateChanged,
  signInWithCredential,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
} from 'firebase/auth';
import { getStorageKeys } from './storage';
import { getFlashcardsStorageKey } from './flashcards';
import { validateRegistrationInput } from './authValidation';
import { auth, isFirebaseConfigured } from './firebase';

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

function loadLegacyUsers() {
  try {
    const raw = window.localStorage.getItem(AUTH_USERS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveLegacyUsers(users) {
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

function migrateLegacyData(user) {
  const legacyUser = loadLegacyUsers().find(
    (candidate) => candidate.email?.toLowerCase() === user.email?.toLowerCase()
  );
  if (!legacyUser || legacyUser.id === user.uid) return;

  const legacyKeys = getStorageKeys(legacyUser.id);
  const newKeys = getStorageKeys(user.uid);
  const migrationKeys = [
    [legacyKeys.sessionsKey, newKeys.sessionsKey],
    [legacyKeys.settingsKey, newKeys.settingsKey],
    [legacyKeys.diaryKey, newKeys.diaryKey],
    [legacyKeys.tasksKey, newKeys.tasksKey],
    [legacyKeys.backlogKey, newKeys.backlogKey],
    [legacyKeys.mistakesKey, newKeys.mistakesKey],
    [getFlashcardsStorageKey(legacyUser.id), getFlashcardsStorageKey(user.uid)],
  ];
  try {
    for (const [sourceKey, targetKey] of migrationKeys) {
      if (window.localStorage.getItem(targetKey) === null) {
        const value = window.localStorage.getItem(sourceKey);
        if (value !== null) window.localStorage.setItem(targetKey, value);
      }
    }
    window.localStorage.setItem(
      AUTH_USERS_KEY,
      JSON.stringify(loadLegacyUsers().filter((candidate) => candidate.id !== legacyUser.id))
    );
  } catch (error) {
    console.error('Could not migrate legacy StudySprint data.', error);
  }
}

function toStudySprintUser(user) {
  return {
    id: user.uid,
    name: user.displayName || user.email?.split('@')[0] || 'Student',
    email: user.email || '',
    provider: user.providerData?.[0]?.providerId || 'password',
    avatarUrl: user.photoURL || '',
  };
}

function configurationError() {
  return 'Account sign-in is not configured yet. Add the Firebase web app settings to the Vercel environment and redeploy.';
}

function getAuthError(error) {
  switch (error?.code) {
    case 'auth/email-already-in-use':
      return 'An account with this email already exists. Please sign in.';
    case 'auth/invalid-email':
      return 'Please enter a valid email address.';
    case 'auth/weak-password':
      return 'Password must be at least 6 characters.';
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Invalid email or password.';
    case 'auth/popup-blocked':
      return 'The Google sign-in window was blocked. Allow pop-ups and try again.';
    case 'auth/popup-closed-by-user':
      return 'Google sign-in was cancelled.';
    case 'auth/unauthorized-domain':
      return 'This site is not authorized for Firebase Authentication. Add its domain in Firebase Console.';
    default:
      return 'Could not sign in. Check your connection and Firebase Authentication settings, then try again.';
  }
}

export function subscribeToAuth(onUser, onError) {
  if (!auth) {
    onUser(getActiveUser());
    return () => {};
  }
  return onAuthStateChanged(
    auth,
    (user) => {
      if (user) {
        migrateLegacyData(user);
        onUser(toStudySprintUser(user));
      } else {
        onUser(null);
      }
    },
    onError
  );
}

export function isAuthAvailable() {
  return isFirebaseConfigured;
}

export async function registerAccount({ name, email, password }) {
  const cleanName = (name || '').trim();
  const cleanEmail = (email || '').trim().toLowerCase();
  const cleanPass = password || '';

  const validationError = validateRegistrationInput({
    name: cleanName,
    email: cleanEmail,
    password: cleanPass,
  });
  if (validationError) return { ok: false, error: validationError };

  if (!auth) {
    const users = loadLegacyUsers();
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
    saveLegacyUsers([...users, newUser]);
    setActiveUser(newUser);
    return { ok: true, user: newUser, isNew: true };
  }

  try {
    const result = await createUserWithEmailAndPassword(auth, cleanEmail, cleanPass);
    await updateProfile(result.user, { displayName: cleanName });
    migrateLegacyData(result.user);
    return { ok: true, user: toStudySprintUser(result.user), isNew: true };
  } catch (error) {
    return { ok: false, error: getAuthError(error) };
  }
}

export async function loginAccount({ email, password }) {
  const cleanEmail = (email || '').trim().toLowerCase();
  const cleanPass = password || '';

  if (!cleanEmail || !cleanPass) {
    return { ok: false, error: 'Email and password are required.' };
  }

  if (!auth) {
    const users = loadLegacyUsers();
    const found = users.find((u) => u.email === cleanEmail);
    if (!found || found.passwordHash !== simpleHash(cleanPass)) {
      return { ok: false, error: 'Invalid email or password.' };
    }
    setActiveUser(found);
    return { ok: true, user: found, isNew: false };
  }

  try {
    const result = await signInWithEmailAndPassword(auth, cleanEmail, cleanPass);
    migrateLegacyData(result.user);
    return { ok: true, user: toStudySprintUser(result.user), isNew: false };
  } catch (error) {
    return { ok: false, error: getAuthError(error) };
  }
}

export async function loginWithGoogleCredential(credentialJwt) {
  if (!credentialJwt) {
    return { ok: false, error: 'Google did not return a sign-in credential.' };
  }
  if (!auth) return { ok: false, error: configurationError() };

  try {
    const result = await signInWithCredential(
      auth,
      GoogleAuthProvider.credential(credentialJwt)
    );
    migrateLegacyData(result.user);
    return {
      ok: true,
      user: toStudySprintUser(result.user),
      isNew: getAdditionalUserInfo(result)?.isNewUser || false,
    };
  } catch (error) {
    return { ok: false, error: getAuthError(error) };
  }
}

export async function loginWithGooglePopup() {
  if (!auth) return { ok: false, error: configurationError() };
  try {
    const result = await signInWithPopup(auth, new GoogleAuthProvider());
    migrateLegacyData(result.user);
    return {
      ok: true,
      user: toStudySprintUser(result.user),
      isNew: getAdditionalUserInfo(result)?.isNewUser || false,
    };
  } catch (error) {
    return { ok: false, error: getAuthError(error) };
  }
}

export async function logoutAccount() {
  setActiveUser(null);
  if (auth) await signOut(auth);
}
