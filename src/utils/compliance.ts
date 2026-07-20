import { BadgeIn, AppSettings, ComplianceStatus } from '../types';
import { getNextScheduledDeliberation, isBlockedDate, countEligibleBusinessDays } from '../constants/schedule';

/**
 * Get the start of the 13-week rolling window ending today.
 */
export function getWindowStart(windowWeeks: number, fromDate: Date = new Date()): Date {
  const start = new Date(fromDate);
  start.setDate(start.getDate() - windowWeeks * 7);
  start.setHours(0, 0, 0, 0);
  return start;
}

/**
 * Filter badge-ins to those within the rolling window.
 */
export function getBadgeInsInWindow(
  badgeIns: BadgeIn[],
  windowWeeks: number,
  fromDate: Date = new Date()
): BadgeIn[] {
  const windowStart = getWindowStart(windowWeeks, fromDate);
  return badgeIns.filter((b) => {
    const d = new Date(b.date);
    return d >= windowStart && d <= fromDate && !isBlockedDate(b.date);
  });
}

/**
 * Calculate full compliance status.
 */
export function calculateCompliance(
  badgeIns: BadgeIn[],
  settings: AppSettings,
  fromDate: Date = new Date()
): ComplianceStatus {
  const windowStart = getWindowStart(settings.windowWeeks, fromDate);
  const windowEnd = new Date(fromDate);
  windowEnd.setHours(23, 59, 59, 999);

  const inWindow = getBadgeInsInWindow(badgeIns, settings.windowWeeks, fromDate);
  const badgeInsInWindow = inWindow.length;
  const remaining = Math.max(0, settings.requiredDays - badgeInsInWindow);
  const isCompliant = badgeInsInWindow >= settings.requiredDays;

  // Eligible business days (excludes weekends, holidays, and closures)
  const windowStartStr = toDateString(windowStart);
  const todayStr = toDateString(fromDate);

  const eligibleDaysElapsed = Math.max(1, countEligibleBusinessDays(windowStartStr, todayStr));

  // Next scheduled deliberation (used for projection + countdown)
  const scheduled = getNextScheduledDeliberation(fromDate);

  // For projection: count eligible days remaining until next deliberation's data pull
  const dataPullStr = scheduled ? scheduled.dataPull : todayStr;
  const tomorrowDate = new Date(fromDate);
  tomorrowDate.setDate(tomorrowDate.getDate() + 1);
  const eligibleDaysRemaining = dataPullStr > todayStr
    ? countEligibleBusinessDays(toDateString(tomorrowDate), dataPullStr)
    : 0;

  // Weeks elapsed/remaining (for display)
  const msElapsed = fromDate.getTime() - windowStart.getTime();
  const weeksElapsed = Math.max(1, msElapsed / (7 * 24 * 60 * 60 * 1000));
  const weeksRemaining = Math.max(0, settings.windowWeeks - weeksElapsed);

  // Pace: badge-ins per week, normalized from eligible days
  const currentPacePerWeek = badgeInsInWindow / (eligibleDaysElapsed / 5);

  // Project forward using eligible days until data pull
  const projectedTotal = badgeInsInWindow + (currentPacePerWeek / 5) * eligibleDaysRemaining;
  const projectedCompliant = projectedTotal >= settings.requiredDays;

  // Surplus: positive means wiggle room, negative means deficit
  const surplusDays = badgeInsInWindow - settings.requiredDays;

  // Next deliberation: manual override > schedule > interval fallback
  const nextDelib = settings.nextDeliberationDate
    ? new Date(settings.nextDeliberationDate)
    : scheduled
      ? new Date(scheduled.communication)
      : getNextDeliberation(settings.deliberationIntervalWeeks, fromDate);
  const daysUntilDeliberation = Math.max(
    0,
    Math.ceil((nextDelib.getTime() - fromDate.getTime()) / (24 * 60 * 60 * 1000))
  );

  return {
    badgeInsInWindow,
    required: settings.requiredDays,
    remaining,
    isCompliant,
    windowStart: windowStart.toISOString().split('T')[0],
    windowEnd: windowEnd.toISOString().split('T')[0],
    nextDeliberation: nextDelib.toISOString().split('T')[0],
    daysUntilDeliberation,
    weeksElapsedInWindow: Math.round(weeksElapsed * 10) / 10,
    weeksRemainingInWindow: Math.round(weeksRemaining * 10) / 10,
    currentPacePerWeek: Math.round(currentPacePerWeek * 10) / 10,
    projectedTotal: Math.round(projectedTotal),
    projectedCompliant,
    surplusDays,
  };
}

/**
 * Estimate the next deliberation date based on a recurring interval.
 * Falls back to interval-based calculation if no explicit date is set.
 */
function getNextDeliberation(intervalWeeks: number, fromDate: Date): Date {
  // Default: assume deliberations started at some epoch and recur every N weeks
  // For simplicity, project forward from today in increments of intervalWeeks
  const next = new Date(fromDate);
  next.setDate(next.getDate() + intervalWeeks * 7);
  return next;
}

/**
 * Get the required pace (days/week) to hit compliance by a target date.
 */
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

/**
 * Determine urgency level for UI coloring.
 */
export function getUrgencyLevel(status: ComplianceStatus): 'good' | 'warning' | 'critical' {
  if (status.isCompliant) return 'good';
  if (status.projectedCompliant) return 'warning';
  return 'critical';
}

/**
 * Format date as YYYY-MM-DD.
 */
export function toDateString(date: Date): string {
  return date.toISOString().split('T')[0];
}

/**
 * Check if a badge-in already exists for a given date.
 */
export function hasBadgeInForDate(badgeIns: BadgeIn[], date: string): boolean {
  return badgeIns.some((b) => b.date === date);
}

/**
 * Generate a unique ID.
 */
export function generateId(): string {
  return Date.now().toString(36) + Math.random().toString(36).substring(2, 8);
}
