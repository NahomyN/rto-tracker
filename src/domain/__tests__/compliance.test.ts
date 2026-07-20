import { BadgeIn, AppSettings, ComplianceStatus, DEFAULT_SETTINGS } from '../../types';
import {
  getWindowBounds,
  getBadgeInsInWindow,
  calculateCompliance,
  getRequiredPace,
  getUrgencyLevel,
  hasBadgeInForDate,
} from '../compliance';
import { parseLocalDate } from '../dates';

function mkBadges(dates: string[]): BadgeIn[] {
  return dates.map((date, i) => ({ id: `b${i}`, date, timestamp: 0 }));
}

function mkSettings(overrides: Partial<AppSettings> = {}): AppSettings {
  return { ...DEFAULT_SETTINGS, nextDeliberationDate: '', ...overrides };
}

function mkStatus(overrides: Partial<ComplianceStatus>): ComplianceStatus {
  return {
    badgeInsInWindow: 0,
    required: 20,
    remaining: 20,
    isCompliant: false,
    windowStart: '2026-04-21',
    windowEnd: '2026-07-21',
    nextDeliberation: '2026-07-29',
    daysUntilDeliberation: 8,
    weeksElapsedInWindow: 13,
    weeksRemainingInWindow: 0,
    currentPacePerWeek: 0,
    projectedTotal: 0,
    projectedCompliant: false,
    surplusDays: -20,
    ...overrides,
  };
}

// Tuesday 2026-07-21, local midnight. 13 weeks earlier is 2026-04-21.
const TODAY = parseLocalDate('2026-07-21');

describe('getWindowBounds — rolling mode', () => {
  test('window is the last windowWeeks*7 days ending today (inclusive)', () => {
    const b = getWindowBounds(mkSettings(), TODAY);
    expect(b).toEqual({
      startStr: '2026-04-21',
      endStr: '2026-07-21',
      fullEndStr: '2026-07-21',
      mode: 'rolling',
    });
  });
});

describe('getWindowBounds — schedule mode', () => {
  test('uses the fixed window of the next deliberation entry', () => {
    // Next communication on/after 2026-07-21 is 2026-07-29:
    // window 2026-04-20..2026-07-17 (already fully in the past on 07-21).
    const b = getWindowBounds(mkSettings({ windowMode: 'schedule' }), TODAY);
    expect(b).toEqual({
      startStr: '2026-04-20',
      endStr: '2026-07-17',
      fullEndStr: '2026-07-17',
      mode: 'schedule',
    });
  });

  test('caps endStr at today when the scheduled window is still open', () => {
    // On 2026-07-01 the next communication is also 2026-07-29 (same window),
    // but today < windowEnd so counting stops at today.
    const b = getWindowBounds(
      mkSettings({ windowMode: 'schedule' }),
      parseLocalDate('2026-07-01')
    );
    expect(b).toEqual({
      startStr: '2026-04-20',
      endStr: '2026-07-01',
      fullEndStr: '2026-07-17',
      mode: 'schedule',
    });
  });

  test('falls back to rolling past the end of the schedule', () => {
    const b = getWindowBounds(
      mkSettings({ windowMode: 'schedule' }),
      parseLocalDate('2027-02-01')
    );
    expect(b.mode).toBe('rolling');
  });
});

describe('getBadgeInsInWindow', () => {
  const bounds = { startStr: '2026-04-21', endStr: '2026-07-21', fullEndStr: '2026-07-21', mode: 'rolling' as const };

  test('includes boundary dates, excludes outside dates', () => {
    const badges = mkBadges(['2026-04-20', '2026-04-21', '2026-07-21']);
    expect(getBadgeInsInWindow(badges, bounds).map((b) => b.date)).toEqual([
      '2026-04-21',
      '2026-07-21',
    ]);
  });

  test('excludes weekends and company holidays', () => {
    // 2026-07-11 is a Saturday; 2026-06-19 is Juneteenth (holiday).
    const badges = mkBadges(['2026-07-11', '2026-06-19', '2026-07-20']);
    expect(getBadgeInsInWindow(badges, bounds).map((b) => b.date)).toEqual(['2026-07-20']);
  });
});

describe('calculateCompliance', () => {
  test('counts, remaining, surplus, and compliance flag', () => {
    // 3 valid weekday badge-ins with requiredDays lowered to 3.
    const badges = mkBadges(['2026-07-15', '2026-07-16', '2026-07-17']);
    const s = calculateCompliance(badges, mkSettings({ requiredDays: 3 }), TODAY);
    expect(s.badgeInsInWindow).toBe(3);
    expect(s.remaining).toBe(0);
    expect(s.isCompliant).toBe(true);
    expect(s.surplusDays).toBe(0);
  });

  test('deficit case', () => {
    const badges = mkBadges(['2026-07-15']);
    const s = calculateCompliance(badges, mkSettings(), TODAY);
    expect(s.badgeInsInWindow).toBe(1);
    expect(s.remaining).toBe(19);
    expect(s.isCompliant).toBe(false);
    expect(s.surplusDays).toBe(-19);
  });

  test('windowStart/windowEnd reflect the official window in schedule mode', () => {
    const s = calculateCompliance([], mkSettings({ windowMode: 'schedule' }), TODAY);
    expect(s.windowStart).toBe('2026-04-20');
    expect(s.windowEnd).toBe('2026-07-17');
  });

  test('projection adds nothing when the data pull is already past', () => {
    // On 2026-07-21 the next entry's dataPull (2026-07-20) is in the past,
    // so projectedTotal equals the current count.
    const badges = mkBadges(['2026-07-15', '2026-07-16']);
    const s = calculateCompliance(badges, mkSettings(), TODAY);
    expect(s.projectedTotal).toBe(2);
    expect(s.projectedCompliant).toBe(false);
  });

  test('manual nextDeliberationDate override wins over the schedule', () => {
    const s = calculateCompliance(
      [],
      mkSettings({ nextDeliberationDate: '2026-08-15' }),
      TODAY
    );
    expect(s.nextDeliberation).toBe('2026-08-15');
    expect(s.daysUntilDeliberation).toBe(25);
  });

  test('falls back to the schedule communication date when no override', () => {
    const s = calculateCompliance([], mkSettings(), TODAY);
    expect(s.nextDeliberation).toBe('2026-07-29');
    expect(s.daysUntilDeliberation).toBe(8);
  });
});

describe('getRequiredPace', () => {
  test('deficit spread over remaining weeks', () => {
    expect(getRequiredPace(14, 20, 3)).toBe(2);
  });
  test('zero when already compliant', () => {
    expect(getRequiredPace(20, 20, 3)).toBe(0);
  });
  test('Infinity when out of time with a deficit', () => {
    expect(getRequiredPace(10, 20, 0)).toBe(Infinity);
  });
});

describe('getUrgencyLevel', () => {
  test('good when compliant', () => {
    expect(getUrgencyLevel(mkStatus({ isCompliant: true }))).toBe('good');
  });
  test('warning when not compliant but projected compliant', () => {
    expect(
      getUrgencyLevel(mkStatus({ isCompliant: false, projectedCompliant: true }))
    ).toBe('warning');
  });
  test('critical when neither', () => {
    expect(
      getUrgencyLevel(mkStatus({ isCompliant: false, projectedCompliant: false }))
    ).toBe('critical');
  });
});

describe('hasBadgeInForDate', () => {
  test('finds exact date match', () => {
    const badges = mkBadges(['2026-07-20']);
    expect(hasBadgeInForDate(badges, '2026-07-20')).toBe(true);
    expect(hasBadgeInForDate(badges, '2026-07-21')).toBe(false);
  });
});
