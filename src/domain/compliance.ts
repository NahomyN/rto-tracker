import { BadgeIn, AppSettings, ComplianceStatus, WindowMode } from '../types';
import {
  getNextScheduledDeliberation,
  isBlockedDate,
  countEligibleBusinessDays,
} from '../constants/schedule';
import { toLocalDateString, parseLocalDate, addDays } from './dates';

const DAY_MS = 24 * 60 * 60 * 1000;
const WEEK_MS = 7 * DAY_MS;

export interface WindowBounds {
  startStr: string; // inclusive YYYY-MM-DD
  endStr: string; // inclusive YYYY-MM-DD, capped at "today" for counting
  fullEndStr: string; // official window end; equals endStr in rolling mode
  mode: WindowMode;
}

export function getWindowBounds(settings: AppSettings, fromDate: Date = new Date()): WindowBounds {
  const todayStr = toLocalDateString(fromDate);
  if (settings.windowMode === 'schedule') {
    const entry = getNextScheduledDeliberation(fromDate);
    if (entry) {
      return {
        startStr: entry.windowStart,
        endStr: entry.windowEnd < todayStr ? entry.windowEnd : todayStr,
        fullEndStr: entry.windowEnd,
        mode: 'schedule',
      };
    }
    // Past the end of the hardcoded schedule — fall through to rolling.
  }
  const startStr = toLocalDateString(addDays(fromDate, -settings.windowWeeks * 7));
  return { startStr, endStr: todayStr, fullEndStr: todayStr, mode: 'rolling' };
}

export function getBadgeInsInWindow(badgeIns: BadgeIn[], bounds: WindowBounds): BadgeIn[] {
  return badgeIns.filter(
    (b) => b.date >= bounds.startStr && b.date <= bounds.endStr && !isBlockedDate(b.date)
  );
}

export function calculateCompliance(
  badgeIns: BadgeIn[],
  settings: AppSettings,
  fromDate: Date = new Date()
): ComplianceStatus {
  const todayStr = toLocalDateString(fromDate);
  const bounds = getWindowBounds(settings, fromDate);

  const inWindow = getBadgeInsInWindow(badgeIns, bounds);
  const badgeInsInWindow = inWindow.length;
  const remaining = Math.max(0, settings.requiredDays - badgeInsInWindow);
  const isCompliant = badgeInsInWindow >= settings.requiredDays;

  // Eligible business days (weekdays minus holidays/closures) elapsed in the window.
  const eligibleDaysElapsed = Math.max(1, countEligibleBusinessDays(bounds.startStr, bounds.endStr));

  const scheduled = getNextScheduledDeliberation(fromDate);

  // Project forward over eligible days until the next data pull — clamped, in
  // schedule mode, at the official window end (badge-ins between windowEnd and
  // the data pull cannot count toward the cycle).
  const dataPullStr = scheduled ? scheduled.dataPull : todayStr;
  const horizonStr =
    bounds.mode === 'schedule' && bounds.fullEndStr < dataPullStr
      ? bounds.fullEndStr
      : dataPullStr;
  const tomorrowStr = toLocalDateString(addDays(fromDate, 1));
  const eligibleDaysRemaining =
    horizonStr > todayStr ? countEligibleBusinessDays(tomorrowStr, horizonStr) : 0;

  const windowStartDate = parseLocalDate(bounds.startStr);
  const weeksElapsed = Math.max(1, (fromDate.getTime() - windowStartDate.getTime()) / WEEK_MS);
  const weeksRemaining =
    bounds.mode === 'schedule'
      ? Math.max(0, (parseLocalDate(bounds.fullEndStr).getTime() - fromDate.getTime()) / WEEK_MS)
      : Math.max(0, settings.windowWeeks - weeksElapsed);

  const currentPacePerWeek = badgeInsInWindow / (eligibleDaysElapsed / 5);
  const projectedTotal = badgeInsInWindow + (currentPacePerWeek / 5) * eligibleDaysRemaining;
  const projectedCompliant = projectedTotal >= settings.requiredDays;
  const surplusDays = badgeInsInWindow - settings.requiredDays;

  // Next deliberation: manual override > official schedule > interval fallback.
  const nextDelib = settings.nextDeliberationDate
    ? parseLocalDate(settings.nextDeliberationDate)
    : scheduled
      ? parseLocalDate(scheduled.communication)
      : addDays(fromDate, settings.deliberationIntervalWeeks * 7);
  const daysUntilDeliberation = Math.max(
    0,
    Math.ceil((nextDelib.getTime() - fromDate.getTime()) / DAY_MS)
  );

  return {
    badgeInsInWindow,
    required: settings.requiredDays,
    remaining,
    isCompliant,
    windowStart: bounds.startStr,
    windowEnd: bounds.fullEndStr,
    nextDeliberation: toLocalDateString(nextDelib),
    daysUntilDeliberation,
    weeksElapsedInWindow: Math.round(weeksElapsed * 10) / 10,
    weeksRemainingInWindow: Math.round(weeksRemaining * 10) / 10,
    currentPacePerWeek: Math.round(currentPacePerWeek * 10) / 10,
    eligibleDaysRemaining,
    projectedTotal: Math.round(projectedTotal),
    projectedCompliant,
    surplusDays,
  };
}

export function getRequiredPace(
  currentBadgeIns: number,
  required: number,
  weeksRemaining: number
): number {
  const deficit = required - currentBadgeIns;
  if (deficit <= 0) return 0;
  if (weeksRemaining <= 0) return Infinity;
  return Math.round((deficit / weeksRemaining) * 10) / 10;
}

export function getUrgencyLevel(status: ComplianceStatus): 'good' | 'warning' | 'critical' {
  if (status.isCompliant) return 'good';
  if (status.projectedCompliant) return 'warning';
  return 'critical';
}

export function hasBadgeInForDate(badgeIns: BadgeIn[], date: string): boolean {
  return badgeIns.some((b) => b.date === date);
}

export function generateId(): string {
  return Date.now().toString(36) + Math.random().toString(36).substring(2, 8);
}
