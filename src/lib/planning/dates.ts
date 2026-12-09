const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const TIME_24H_RE = /^([01]\d|2[0-3]):[0-5]\d$/;

/** Returns true when `value` is a strict `YYYY-MM-DD` string representing a real calendar date. */
export function isValidIsoCalendarDate(value: string): boolean {
  if (!ISO_DATE_RE.test(value)) {
    return false;
  }

  const [yearStr, monthStr, dayStr] = value.split("-");
  const year = Number(yearStr);
  const month = Number(monthStr);
  const day = Number(dayStr);

  if (month < 1 || month > 12 || day < 1 || day > 31) {
    return false;
  }

  const utcDate = new Date(Date.UTC(year, month - 1, day));
  return (
    utcDate.getUTCFullYear() === year &&
    utcDate.getUTCMonth() === month - 1 &&
    utcDate.getUTCDate() === day
  );
}

/** Returns today's date in `YYYY-MM-DD` format using UTC. */
export function getTodayUtcDateString(now: Date = new Date()): string {
  return now.toISOString().slice(0, 10);
}

/** Returns true when `value` is a valid 24-hour `HH:mm` string. */
export function isValidTime24h(value: string): boolean {
  return TIME_24H_RE.test(value);
}

/** Formats an ISO `YYYY-MM-DD` date-only string for display without local timezone shifts. */
export function formatIsoDateDisplay(value: string): string {
  if (!isValidIsoCalendarDate(value)) {
    return value;
  }

  const [yearStr, monthStr, dayStr] = value.split("-");
  const utcDate = new Date(Date.UTC(Number(yearStr), Number(monthStr) - 1, Number(dayStr)));
  return new Intl.DateTimeFormat("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  }).format(utcDate);
}
