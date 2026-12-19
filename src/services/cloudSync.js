import {
  collection,
  deleteDoc,
  doc,
  getDocFromServer,
  onSnapshot,
  setDoc,
} from 'firebase/firestore';
import { db } from './firebase';

function requireDatabase() {
  if (!db) {
    throw new Error('Firebase is not configured.');
  }
  return db;
}

export async function readStudyData(userId) {
  const snapshot = await getDocFromServer(
    doc(requireDatabase(), 'users', userId, 'private', 'study-data')
  );
  return snapshot.exists() ? snapshot.data() : null;
}

export function watchStudyData(userId, onData, onError) {
  return onSnapshot(
    doc(requireDatabase(), 'users', userId, 'private', 'study-data'),
    (snapshot) => {
      if (snapshot.exists()) onData(snapshot.data());
    },
    onError
  );
}

export function saveStudyData(userId, data) {
  return setDoc(doc(requireDatabase(), 'users', userId, 'private', 'study-data'), data);
}

export function watchLeaderboard(onData, onError) {
  return onSnapshot(
    collection(requireDatabase(), 'leaderboards'),
    (snapshot) => {
      onData(snapshot.docs.map((entry) => ({ id: entry.id, ...entry.data() })));
    },
    onError
  );
}

export function saveLeaderboardEntry(userId, entry) {
  return setDoc(doc(requireDatabase(), 'leaderboards', userId), entry);
}

export function removeLeaderboardEntry(userId) {
  return deleteDoc(doc(requireDatabase(), 'leaderboards', userId));
}
