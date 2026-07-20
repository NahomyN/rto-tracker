import { toLocalDateString, parseLocalDate, addDays, todayLocalString } from '../dates';

describe('toLocalDateString', () => {
  test('formats using LOCAL components, not UTC (evening does not roll to tomorrow)', () => {
    // 8:00 PM local on July 20. In any US timezone, toISOString() would yield July 21.
    const eightPm = new Date(2026, 6, 20, 20, 0, 0);
    expect(toLocalDateString(eightPm)).toBe('2026-07-20');
  });

  test('pads month and day', () => {
    expect(toLocalDateString(new Date(2026, 0, 5))).toBe('2026-01-05');
  });
});

describe('parseLocalDate', () => {
  test('returns local midnight of the given day', () => {
    const d = parseLocalDate('2026-07-20');
    expect(d.getFullYear()).toBe(2026);
    expect(d.getMonth()).toBe(6);
    expect(d.getDate()).toBe(20);
    expect(d.getHours()).toBe(0);
  });

  test('round-trips with toLocalDateString', () => {
    expect(toLocalDateString(parseLocalDate('2026-12-31'))).toBe('2026-12-31');
  });
});

describe('addDays', () => {
  test('crosses month boundaries', () => {
    expect(toLocalDateString(addDays(parseLocalDate('2026-07-31'), 1))).toBe('2026-08-01');
  });

  test('handles negative offsets across DST spring-forward (US 2026-03-08)', () => {
    expect(toLocalDateString(addDays(parseLocalDate('2026-03-09'), -2))).toBe('2026-03-07');
  });

  test('does not mutate its input', () => {
    const base = parseLocalDate('2026-07-20');
    addDays(base, 5);
    expect(toLocalDateString(base)).toBe('2026-07-20');
  });
});

describe('todayLocalString', () => {
  test('matches manual local formatting of now', () => {
    expect(todayLocalString()).toBe(toLocalDateString(new Date()));
  });
});
