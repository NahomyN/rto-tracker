import { toLocalDateString } from '../domain/dates';

/**
 * Hardcoded deliberation schedule from the official RTO policy.
 * Each entry represents one compliance check cycle.
 */
export interface DeliberationEntry {
  communication: string; // when employees are notified (YYYY-MM-DD)
  dataPull: string; // when attendance data is pulled
  windowStart: string; // attendance window start
  windowEnd: string; // attendance window end
}

export const DELIBERATION_SCHEDULE: DeliberationEntry[] = [
  { communication: '2025-12-03', dataPull: '2025-11-18', windowStart: '2025-08-15', windowEnd: '2025-11-14' },
  { communication: '2026-01-28', dataPull: '2026-01-20', windowStart: '2025-10-20', windowEnd: '2026-01-16' },
  { communication: '2026-02-25', dataPull: '2026-02-17', windowStart: '2025-11-17', windowEnd: '2026-02-13' },
  { communication: '2026-03-25', dataPull: '2026-03-16', windowStart: '2025-12-15', windowEnd: '2026-03-13' },
  { communication: '2026-04-29', dataPull: '2026-04-20', windowStart: '2026-01-19', windowEnd: '2026-04-17' },
  { communication: '2026-05-27', dataPull: '2026-05-18', windowStart: '2026-02-16', windowEnd: '2026-05-15' },
  { communication: '2026-06-24', dataPull: '2026-06-15', windowStart: '2026-03-16', windowEnd: '2026-06-12' },
  { communication: '2026-07-29', dataPull: '2026-07-20', windowStart: '2026-04-20', windowEnd: '2026-07-17' },
  { communication: '2026-08-26', dataPull: '2026-08-17', windowStart: '2026-05-18', windowEnd: '2026-08-14' },
  { communication: '2026-09-30', dataPull: '2026-09-21', windowStart: '2026-06-22', windowEnd: '2026-09-18' },
  { communication: '2026-10-28', dataPull: '2026-10-19', windowStart: '2026-07-20', windowEnd: '2026-10-16' },
  { communication: '2026-12-02', dataPull: '2026-11-16', windowStart: '2026-08-17', windowEnd: '2026-11-13' },
  { communication: '2027-01-06', dataPull: '2026-12-21', windowStart: '2026-09-21', windowEnd: '2026-12-18' },
];

/**
 * Find the next deliberation entry from the schedule whose communication date
 * is today or in the future. Returns null if past the end of the schedule.
 */
export function getNextScheduledDeliberation(
  fromDate: Date = new Date()
): DeliberationEntry | null {
  const today = toLocalDateString(fromDate);
  return DELIBERATION_SCHEDULE.find((entry) => entry.communication >= today) ?? null;
}

// --- Exclusion dates ---

export interface ExclusionEntry {
  start: string;
  end: string;
  label: string;
  type: 'holiday' | 'closure';
}

export const EXCLUSION_ENTRIES: ExclusionEntry[] = [
  // Holidays (office closed — blocked)
  { start: '2025-09-01', end: '2025-09-01', label: 'Labor Day', type: 'holiday' },
  { start: '2025-10-13', end: '2025-10-13', label: "Indigenous People's Day", type: 'holiday' },
  { start: '2025-11-11', end: '2025-11-11', label: "Veteran's Day", type: 'holiday' },
  { start: '2026-01-19', end: '2026-01-19', label: 'MLK Day', type: 'holiday' },
  { start: '2026-02-16', end: '2026-02-16', label: "President's Day", type: 'holiday' },
  { start: '2026-05-25', end: '2026-05-25', label: 'Memorial Day', type: 'holiday' },
  { start: '2026-06-19', end: '2026-06-19', label: 'Juneteenth', type: 'holiday' },
  { start: '2026-09-07', end: '2026-09-07', label: 'Labor Day', type: 'holiday' },
  { start: '2026-10-12', end: '2026-10-12', label: "Indigenous People's Day", type: 'holiday' },
  { start: '2026-11-11', end: '2026-11-11', label: "Veteran's Day", type: 'holiday' },

  // Closures (can badge in — reduces eligible days)
  { start: '2025-11-24', end: '2025-11-28', label: 'Thanksgiving Week', type: 'closure' },
  { start: '2025-12-22', end: '2026-01-02', label: 'Holiday Break', type: 'closure' },
  { start: '2026-05-18', end: '2026-05-22', label: 'Strategy Sessions', type: 'closure' }, // estimated mid-May
  { start: '2026-06-29', end: '2026-07-03', label: '4th of July Week', type: 'closure' },
  { start: '2026-11-23', end: '2026-11-27', label: 'Thanksgiving Week', type: 'closure' },
];

// Sanctioned toISOString exception: operates only on self-constructed
// UTC-midnight dates (never device-local "now"), so it is timezone-independent.
function toUTCDateString(d: Date): string {
  return d.toISOString().split('T')[0];
}

function expandEntries(entries: ExclusionEntry[]): Set<string> {
  const dates = new Set<string>();
  for (const entry of entries) {
    const cur = new Date(entry.start + 'T00:00:00Z');
    const end = new Date(entry.end + 'T00:00:00Z');
    while (cur <= end) {
      const day = cur.getUTCDay();
      if (day !== 0 && day !== 6) {
        dates.add(toUTCDateString(cur));
      }
      cur.setUTCDate(cur.getUTCDate() + 1);
    }
  }
  return dates;
}

export const HOLIDAY_DATES: Set<string> = expandEntries(
  EXCLUSION_ENTRIES.filter((e) => e.type === 'holiday')
);

export const CLOSURE_DATES: Set<string> = expandEntries(
  EXCLUSION_ENTRIES.filter((e) => e.type === 'closure')
);

export const ALL_EXCLUSION_DATES: Set<string> = new Set([
  ...HOLIDAY_DATES,
  ...CLOSURE_DATES,
]);

export function isHoliday(dateStr: string): boolean {
  return HOLIDAY_DATES.has(dateStr);
}

export function isClosure(dateStr: string): boolean {
  return CLOSURE_DATES.has(dateStr);
}

export function isWeekend(dateStr: string): boolean {
  const d = new Date(dateStr + 'T00:00:00Z');
  const day = d.getUTCDay();
  return day === 0 || day === 6;
}

/** Holiday or weekend — these dates are fully blocked (can't badge in). */
export function isBlockedDate(dateStr: string): boolean {
  return isHoliday(dateStr) || isWeekend(dateStr);
}

/** Count weekdays that are NOT exclusions (holiday or closure) in a date range. */
export function countEligibleBusinessDays(startStr: string, endStr: string): number {
  let count = 0;
  const cur = new Date(startStr + 'T00:00:00Z');
  const end = new Date(endStr + 'T00:00:00Z');
  while (cur <= end) {
    const day = cur.getUTCDay();
    const ds = toUTCDateString(cur);
    if (day !== 0 && day !== 6 && !ALL_EXCLUSION_DATES.has(ds)) {
      count++;
    }
    cur.setUTCDate(cur.getUTCDate() + 1);
  }
  return count;
}
