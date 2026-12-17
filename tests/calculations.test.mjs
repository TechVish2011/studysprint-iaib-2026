import assert from 'node:assert/strict';
import test from 'node:test';
import {
  addDaysISO,
  daysBetweenISO,
  getLastSevenDaysWindow,
  parseLocalDate,
} from '../src/utils/dates.js';
import { validateSessionInput } from '../src/utils/validation.js';
import {
  getSubjectBreakdown,
  getWeakestSubject,
  getWeeklyProgress,
} from '../src/services/calculations.js';
import { generateSmartAlerts } from '../src/services/alerts.js';

test('parseLocalDate rejects impossible calendar dates', () => {
  assert.equal(parseLocalDate('2026-02-30'), null);
  assert.equal(parseLocalDate('2026-04-31'), null);
  assert.equal(parseLocalDate('2026-13-01'), null);
  assert.equal(parseLocalDate('not-a-date'), null);
  assert.notEqual(parseLocalDate('2026-02-28'), null);
});

test('validateSessionInput rejects impossible dates and negative minutes', () => {
  const res = validateSessionInput({
    date: '2026-02-30',
    subject: 'Mathematics',
    topic: 'Algebra',
    minutes: -10,
    confidence: 6,
  });
  assert.equal(res.isValid, false);
  assert.ok(res.errors.date);
  assert.ok(res.errors.minutes);
  assert.ok(res.errors.confidence);
});

test('rolling 7-day window includes today and preceding 6 days only', () => {
  const ref = '2026-12-17';
  const win = getLastSevenDaysWindow(ref);
  assert.equal(win.startISO, '2026-12-11');
  assert.equal(win.endISO, '2026-12-17');
  assert.equal(win.dates.length, 7);

  const sessions = [
    { id: '1', date: '2026-12-17', subject: 'Mathematics', topic: 'T1', minutes: 60, confidence: 4 },
    { id: '2', date: '2026-12-11', subject: 'Science', topic: 'T2', minutes: 60, confidence: 2 },
    { id: '3', date: '2026-12-10', subject: 'English', topic: 'T3', minutes: 120, confidence: 5 },
  ];

  const weekly = getWeeklyProgress(sessions, 10, ref);
  assert.equal(weekly.totalMinutes, 120);
  assert.equal(weekly.remainingMinutes, 480);
  assert.equal(weekly.sessionsCount, 2);
});

test('weakest subject handles ties transparently', () => {
  const sessions = [
    { id: '1', date: '2026-12-16', subject: 'Mathematics', topic: 'A', minutes: 45, confidence: 2 },
    { id: '2', date: '2026-12-15', subject: 'Science', topic: 'B', minutes: 45, confidence: 2 },
    { id: '3', date: '2026-12-15', subject: 'English', topic: 'C', minutes: 45, confidence: 5 },
  ];
  const breakdown = getSubjectBreakdown(sessions, ['Mathematics', 'Science', 'English'], '2026-12-17');
  const weakest = getWeakestSubject(breakdown);
  assert.equal(weakest.hasData, true);
  assert.equal(weakest.isTie, true);
  assert.deepEqual(weakest.tiedSubjects, ['Mathematics', 'Science']);
});

test('alerts compute exact neglected days and weekly remaining time', () => {
  const ref = '2026-12-17';
  const sessions = [
    { id: '1', date: addDaysISO(ref, -3), subject: 'Science', topic: 'Optics', minutes: 180, confidence: 4 },
  ];
  assert.equal(daysBetweenISO(addDaysISO(ref, -3), ref), 3);

  const alerts = generateSmartAlerts(
    sessions,
    { weeklyGoalHours: 10, subjects: ['Science', 'Mathematics'] },
    ref
  );
  assert.ok(alerts.some((a) => a.message === "You haven't studied Science for 3 days."));
  assert.ok(alerts.some((a) => a.message === "You're 7 hours short of this week's 10h target."));
});
