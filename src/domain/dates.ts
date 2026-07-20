/**
 * Local-date helpers. All user-facing dates in this app are YYYY-MM-DD strings
 * derived from LOCAL date components. Never use toISOString() for these:
 * it converts to UTC, so an evening badge-in in a western timezone would be
 * recorded under tomorrow's date.
 */

export function toLocalDateString(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function parseLocalDate(dateStr: string): Date {
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function addDays(date: Date, days: number): Date {
  const result = new Date(date);
  result.setDate(result.getDate() + days);
  return result;
}

export function todayLocalString(): string {
  return toLocalDateString(new Date());
}
