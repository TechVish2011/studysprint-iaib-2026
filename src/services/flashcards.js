import { addDaysISO, getTodayISO } from '../utils/dates.js';

export function getFlashcardsStorageKey(userId) {
  return `studysprint_flashcards_${userId || 'default'}`;
}

export function loadFlashcards(userId) {
  try {
    const raw = window.localStorage.getItem(getFlashcardsStorageKey(userId));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveFlashcards(cards, userId) {
  try {
    window.localStorage.setItem(getFlashcardsStorageKey(userId), JSON.stringify(cards));
    return true;
  } catch {
    return false;
  }
}

export function createFlashcard({ subject, front, back }) {
  const today = getTodayISO();
  return {
    id: `fc_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    subject: (subject || 'General').trim(),
    front: (front || '').trim(),
    back: (back || '').trim(),
    intervalDays: 0,
    easeFactor: 2.5,
    repetitions: 0,
    dueDate: today,
    createdAt: new Date().toISOString(),
  };
}

/**
 * SM-2 spaced repetition update: quality 1=Again, 3=Good, 5=Easy.
 */
export function reviewFlashcard(card, quality = 3, referenceISO = getTodayISO()) {
  let { intervalDays = 0, easeFactor = 2.5, repetitions = 0 } = card;

  if (quality < 3) {
    repetitions = 0;
    intervalDays = 1;
  } else {
    if (repetitions === 0) intervalDays = 1;
    else if (repetitions === 1) intervalDays = 4;
    else intervalDays = Math.round(intervalDays * easeFactor);
    repetitions += 1;
  }

  easeFactor = Math.max(
    1.3,
    Math.round((easeFactor + (0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02))) * 100) / 100
  );

  return {
    ...card,
    intervalDays,
    easeFactor,
    repetitions,
    dueDate: addDaysISO(referenceISO, intervalDays),
    lastReviewedAt: new Date().toISOString(),
  };
}

export function getDueFlashcards(cards, referenceISO = getTodayISO()) {
  return cards.filter((c) => !c.dueDate || c.dueDate <= referenceISO);
}
