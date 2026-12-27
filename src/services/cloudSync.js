import {
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  runTransaction,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { db } from './firebase';
import { mergeStudyDataChanges } from './storage';

function requireDatabase() {
  if (!db) {
    throw new Error('Firebase is not configured.');
  }
  return db;
}

export function watchStudyData(userId, onData, onError) {
  return onSnapshot(
    doc(requireDatabase(), 'users', userId, 'private', 'study-data'),
    { includeMetadataChanges: true },
    (snapshot) => {
      if (snapshot.metadata.fromCache) {
        onData(undefined);
      } else if (!snapshot.metadata.hasPendingWrites) {
        onData(snapshot.exists() ? snapshot.data() : null);
      }
    },
    onError
  );
}

export function saveStudyData(userId, changes, baseline, initialData) {
  const database = requireDatabase();
  const reference = doc(database, 'users', userId, 'private', 'study-data');
  return runTransaction(database, async (transaction) => {
    const snapshot = await transaction.get(reference);
    const current = snapshot.data() || {};
    const patch = !snapshot.exists() && initialData ? initialData : changes;
    if (!Object.keys(patch).length) return current;
    const data = { ...mergeStudyDataChanges(current, baseline, patch), updatedAt: new Date().toISOString() };
    transaction.set(reference, data, { mergeFields: Object.keys(data) });
    return { ...current, ...data };
  });
}

export function importAndroidFocusSessions(userId, sessions) {
  const database = requireDatabase();
  const reference = doc(database, 'users', userId, 'private', 'study-data');
  return runTransaction(database, async (transaction) => {
    const snapshot = await transaction.get(reference);
    const existing = snapshot.data()?.sessions;
    const current = Array.isArray(existing) ? existing : [];
    const ids = new Set(current.map((session) => session.id));
    const additions = sessions.filter((session) => !ids.has(session.id));
    if (additions.length) {
      transaction.set(reference, {
        sessions: [...additions, ...current],
        updatedAt: new Date().toISOString(),
      }, { mergeFields: ['sessions', 'updatedAt'] });
    }
  });
}

export function watchLeaderboard(onData, onError) {
  return onSnapshot(
    collection(requireDatabase(), 'leaderboards'),
    { includeMetadataChanges: true },
    (snapshot) => {
      if (snapshot.metadata.fromCache) onData(null);
      else if (!snapshot.metadata.hasPendingWrites) {
        onData(snapshot.docs.map((entry) => ({ ...entry.data(), id: entry.id })));
      }
    },
    onError
  );
}

export function saveLeaderboardEntry(userId, entry) {
  return setDoc(doc(requireDatabase(), 'leaderboards', userId), entry);
}

export function updateLeaderboardEntry(userId, entry) {
  return updateDoc(doc(requireDatabase(), 'leaderboards', userId), entry);
}

export function removeLeaderboardEntry(userId) {
  return deleteDoc(doc(requireDatabase(), 'leaderboards', userId));
}
