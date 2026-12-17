const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Formats a Date object into a local YYYY-MM-DD string without UTC timezone shifts.
 */
export function formatLocalDateISO(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Returns today's local date in YYYY-MM-DD format.
 */
export function getTodayISO() {
  return formatLocalDateISO(new Date());
}

/**
 * Parses a YYYY-MM-DD string strictly in local time.
 * Returns null for malformed or impossible calendar dates (e.g. 2026-02-30).
 */
export function parseLocalDate(dateStr) {
  if (typeof dateStr !== 'string' || !ISO_DATE_RE.test(dateStr)) {
    return null;
  }
  const [yearStr, monthStr, dayStr] = dateStr.split('-');
  const year = Number(yearStr);
  const month = Number(monthStr);
  const day = Number(dayStr);

  if (!Number.isInteger(year) || !Number.isInteger(month) || !Number.isInteger(day)) {
    return null;
  }
  if (month < 1 || month > 12 || day < 1 || day > 31) {
    return null;
  }

  // Construct at local noon to avoid DST midnight boundary shifts.
  const date = new Date(year, month - 1, day, 12, 0, 0, 0);
  if (
    date.getFullYear() !== year ||
    date.getMonth() !== month - 1 ||
    date.getDate() !== day
  ) {
    return null;
  }
  return date;
}

/**
 * Checks whether a date string is a valid calendar date not in the future.
 */
export function isValidStudyDate(dateStr, referenceISO = getTodayISO()) {
  const parsed = parseLocalDate(dateStr);
  if (!parsed) return false;
  if (dateStr < '2000-01-01') return false;
  return dateStr <= referenceISO;
}

/**
 * Adds deltaDays to a YYYY-MM-DD date string in local time.
 */
export function addDaysISO(dateStr, deltaDays) {
  const parsed = parseLocalDate(dateStr);
  if (!parsed) return null;
  parsed.setDate(parsed.getDate() + deltaDays);
  return formatLocalDateISO(parsed);
}

/**
 * Computes exact whole calendar days between two YYYY-MM-DD strings (later - earlier).
 */
export function daysBetweenISO(earlierISO, laterISO) {
  const earlier = parseLocalDate(earlierISO);
  const later = parseLocalDate(laterISO);
  if (!earlier || !later) return null;

  const utcEarlier = Date.UTC(earlier.getFullYear(), earlier.getMonth(), earlier.getDate());
  const utcLater = Date.UTC(later.getFullYear(), later.getMonth(), later.getDate());
  return Math.round((utcLater - utcEarlier) / 86400000);
}

/**
 * Returns the IAIB 7-day rolling window: today and the preceding 6 days (inclusive).
 */
export function getLastSevenDaysWindow(referenceISO = getTodayISO()) {
  const dates = [];
  for (let offset = -6; offset <= 0; offset += 1) {
    dates.push(addDaysISO(referenceISO, offset));
  }
  return {
    startISO: dates[0],
    endISO: dates[dates.length - 1],
    dates,
  };
}

/**
 * Returns an array of N local YYYY-MM-DD strings ending on referenceISO.
 */
export function getLastNDaysDates(days, referenceISO = getTodayISO()) {
  const dates = [];
  for (let offset = -(days - 1); offset <= 0; offset += 1) {
    dates.push(addDaysISO(referenceISO, offset));
  }
  return dates;
}

/**
 * Formats YYYY-MM-DD for readable UI display (e.g. "Dec 17, 2026").
 */
export function formatDisplayDate(dateStr) {
  const parsed = parseLocalDate(dateStr);
  if (!parsed) return dateStr || '—';
  return parsed.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

/**
 * Formats YYYY-MM-DD for compact chart axes (e.g. "Thu 17" or "Dec 17").
 */
export function formatShortAxisDate(dateStr) {
  const parsed = parseLocalDate(dateStr);
  if (!parsed) return dateStr || '';
  return parsed.toLocaleDateString(undefined, {
    weekday: 'short',
    day: 'numeric',
  });
}
