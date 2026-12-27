import { getTodayISO, parseLocalDate } from './dates.js';

export const MIN_MINUTES = 1;
export const MAX_MINUTES = 1440;
export const MIN_CONFIDENCE = 1;
export const MAX_CONFIDENCE = 5;
export const MIN_WEEKLY_GOAL = 1;
export const MAX_WEEKLY_GOAL = 100;

export function parseAndroidFocusSessions(message) {
  try {
    const records = JSON.parse(message);
    if (!Array.isArray(records) || records.length > 50) return [];
    const sessions = new Map();
    const timestamp = new Date().toISOString();
    for (const record of records) {
      if (!record || typeof record.id !== 'string' || !/^android-focus-[0-9a-f-]{36}$/i.test(record.id)
        || !parseLocalDate(record.date) || !Number.isInteger(record.minutes)
        || record.minutes < 1 || record.minutes > 240) continue;
      sessions.set(record.id, {
        id: record.id,
        date: record.date,
        subject: 'Other',
        topic: 'Android focus sprint',
        minutes: record.minutes,
        confidence: 3,
        createdAt: timestamp,
        updatedAt: timestamp,
      });
    }
    return [...sessions.values()];
  } catch {
    return [];
  }
}

/**
 * Validates a study session form payload and returns { isValid, errors, cleaned }.
 */
export function validateSessionInput(input, existingSessions = [], editingId = null) {
  const errors = {};
  const todayISO = getTodayISO();

  const date = typeof input.date === 'string' ? input.date.trim() : '';
  const subject = typeof input.subject === 'string' ? input.subject.trim() : '';
  const topic = typeof input.topic === 'string' ? input.topic.trim() : '';
  const rawMinutes = input.minutes;
  const rawConfidence = input.confidence;

  if (!date) {
    errors.date = 'Date is required.';
  } else if (!parseLocalDate(date)) {
    errors.date = 'Please enter a valid calendar date.';
  } else if (date > todayISO) {
    errors.date = 'Study date cannot be in the future.';
  } else if (date < '2000-01-01') {
    errors.date = 'Please enter a date from the year 2000 onward.';
  }

  if (!subject) {
    errors.subject = 'Please select a subject.';
  }

  if (!topic) {
    errors.topic = 'Topic is required.';
  } else if (topic.length < 2) {
    errors.topic = 'Topic must be at least 2 characters.';
  } else if (topic.length > 120) {
    errors.topic = 'Topic must be 120 characters or fewer.';
  }

  const parsedMinutes = Number(rawMinutes);
  if (rawMinutes === '' || rawMinutes === null || rawMinutes === undefined) {
    errors.minutes = 'Minutes studied is required.';
  } else if (!Number.isFinite(parsedMinutes) || !Number.isInteger(parsedMinutes)) {
    errors.minutes = 'Minutes must be a whole number.';
  } else if (parsedMinutes < MIN_MINUTES || parsedMinutes > MAX_MINUTES) {
    errors.minutes = `Minutes must be between ${MIN_MINUTES} and ${MAX_MINUTES}.`;
  }

  const parsedConfidence = Number(rawConfidence);
  if (rawConfidence === '' || rawConfidence === null || rawConfidence === undefined) {
    errors.confidence = 'Confidence rating is required.';
  } else if (
    !Number.isInteger(parsedConfidence) ||
    parsedConfidence < MIN_CONFIDENCE ||
    parsedConfidence > MAX_CONFIDENCE
  ) {
    errors.confidence = 'Confidence must be between 1 and 5.';
  }

  if (Object.keys(errors).length === 0) {
    const normalizedSubject = subject.toLowerCase();
    const normalizedTopic = topic.toLowerCase();
    const duplicate = existingSessions.some(
      (session) =>
        session.id !== editingId &&
        session.date === date &&
        session.subject.trim().toLowerCase() === normalizedSubject &&
        session.topic.trim().toLowerCase() === normalizedTopic &&
        session.minutes === parsedMinutes &&
        session.confidence === parsedConfidence
    );

    if (duplicate) {
      errors.form =
        'A matching study session with the same date, subject, topic, duration, and confidence already exists.';
    }
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
    cleaned: {
      date,
      subject,
      topic,
      minutes: parsedMinutes,
      confidence: parsedConfidence,
    },
  };
}

/**
 * Validates the weekly study goal in hours.
 */
export function validateWeeklyGoal(hours) {
  const num = Number(hours);
  if (hours === '' || hours === null || hours === undefined || !Number.isFinite(num)) {
    return { isValid: false, error: 'Enter a valid weekly target in hours.' };
  }
  if (num < MIN_WEEKLY_GOAL || num > MAX_WEEKLY_GOAL) {
    return {
      isValid: false,
      error: `Weekly goal must be between ${MIN_WEEKLY_GOAL} and ${MAX_WEEKLY_GOAL} hours.`,
    };
  }
  return { isValid: true, error: null, value: Math.round(num * 10) / 10 };
}

/**
 * Validates a new custom subject name.
 */
export function validateSubjectName(name, existingSubjects = []) {
  const trimmed = typeof name === 'string' ? name.trim() : '';
  if (!trimmed) {
    return { isValid: false, error: 'Subject name cannot be empty.' };
  }
  if (trimmed.length < 2 || trimmed.length > 40) {
    return { isValid: false, error: 'Subject name must be between 2 and 40 characters.' };
  }
  const exists = existingSubjects.some(
    (s) => s.trim().toLowerCase() === trimmed.toLowerCase()
  );
  if (exists) {
    return { isValid: false, error: `"${trimmed}" is already in your subject list.` };
  }
  return { isValid: true, error: null, value: trimmed };
}
