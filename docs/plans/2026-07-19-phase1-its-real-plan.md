# RTO Tracker Phase 1 — "It's Real" Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Turn the never-installed prototype into a standalone, provably-correct app ready for TestFlight: current Expo SDK, pure unit-tested compliance domain, configurable window mechanics, and an EAS iOS pipeline prepared up to the user-only login gate.

**Architecture:** Extract all policy math from `src/utils/compliance.ts` into a pure `src/domain/` module (no I/O, no React Native imports) driven by local-date strings to kill a latent UTC timezone bug. Screens and services consume the domain module. A new `windowMode` setting switches between a rolling window and the employer's fixed per-deliberation windows already hardcoded in `src/constants/schedule.ts`.

**Tech Stack:** Expo SDK 57 (from 54), React Native, TypeScript, Jest via `jest-expo`, EAS CLI for iOS builds.

## Global Constraints

- Working directory for every command: `C:\Users\yirna\documents\projects\RTO Tracker\rto-tracker` (repo root).
- Expo SDK target: `expo@^57.0.0`; all native/module versions aligned via `npx expo install --fix`.
- `npx tsc --noEmit` must pass at the end of every task.
- All policy math lives in `src/domain/` — pure functions, no I/O, no `react-native` imports. Domain files must never call `toISOString()` for user-facing dates; user-facing dates are `YYYY-MM-DD` strings built from **local** date components.
- Standing non-goal (PM directive): never add PTO/vacation exemption or proration features. Holidays/closures in `src/constants/schedule.ts` stay exactly as they are (they inform eligible-day pace math only).
- Defaults (pending PM verification, do not change): `requiredDays: 20`, `windowWeeks: 13`, `windowMode: 'rolling'`.
- Commit after every task. End every commit message with:
  `Co-Authored-By: Claude Fable 5 <noreply@anthropic.com>` and
  `Claude-Session: https://claude.ai/code/session_012N5LLMH11MQxUReM6VGo6C`
- Windows machine; shell commands below are POSIX (run via Git Bash) unless noted.

---

### Task 1: Upgrade Expo SDK 54 → 57

**Files:**
- Modify: `package.json`, `package-lock.json` (via expo tooling — do not hand-edit versions)
- Possibly modify: `app.json`, source files, only if `expo-doctor`/`tsc` demand it

**Interfaces:**
- Consumes: nothing (first task)
- Produces: a project where `npx expo-doctor`, `npx tsc --noEmit`, and `npx expo export --platform ios` all succeed on SDK 57. Later tasks assume this baseline.

- [ ] **Step 1: Upgrade expo core and align all dependencies**

Run:
```bash
npx expo install expo@^57.0.0 --fix
npx expo install --fix
```
Expected: `package.json` shows `"expo": "^57..."` and aligned versions for every `expo-*`, `react`, `react-native`, `react-native-*` dependency.

- [ ] **Step 2: Run the project doctor**

Run: `npx expo-doctor`
Expected: all checks pass. Decision rules for failures:
- Version-mismatch warnings → run `npx expo install --fix` again.
- `react-native-calendars` incompatibility → upgrade with `npm install react-native-calendars@latest`.
- New-architecture warnings that don't block export → note in commit message, proceed (no dev-client testing in this task).

- [ ] **Step 3: Typecheck**

Run: `npx tsc --noEmit`
Expected: no errors. Fix any breakage caused by upgraded type packages; keep fixes minimal and behavior-preserving.

- [ ] **Step 4: Verify the app bundles**

Run: `npx expo export --platform ios`
Expected: exits 0, writes a `dist/` folder. Then delete it: `rm -rf dist`.

- [ ] **Step 5: Commit**

```bash
git add -A
git commit -m "chore: upgrade Expo SDK 54 -> 57"
```
(with the trailer lines from Global Constraints — same for all commits below.)

---

### Task 2: Jest harness + local-date utilities (TDD)

**Files:**
- Create: `src/domain/dates.ts`
- Create: `src/domain/__tests__/dates.test.ts`
- Modify: `package.json` (test script, jest preset, dev deps)

**Interfaces:**
- Consumes: nothing
- Produces (exact signatures Tasks 3–5 rely on):
  - `toLocalDateString(date: Date): string` — `YYYY-MM-DD` from local components
  - `parseLocalDate(dateStr: string): Date` — local midnight of that day
  - `addDays(date: Date, days: number): Date` — new Date, same time-of-day
  - `todayLocalString(): string`

- [ ] **Step 1: Install the test harness**

Run:
```bash
npx expo install jest-expo jest
npm install --save-dev @types/jest
```

Add to `package.json` (top level):
```json
"jest": {
  "preset": "jest-expo"
}
```
and inside `"scripts"`:
```json
"test": "jest"
```

- [ ] **Step 2: Write the failing tests**

Create `src/domain/__tests__/dates.test.ts`:
```ts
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
```

- [ ] **Step 3: Run tests to verify they fail**

Run: `npm test -- src/domain/__tests__/dates.test.ts`
Expected: FAIL — cannot find module `../dates`.

- [ ] **Step 4: Implement `src/domain/dates.ts`**

```ts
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
```

- [ ] **Step 5: Run tests to verify they pass**

Run: `npm test -- src/domain/__tests__/dates.test.ts`
Expected: PASS (7 tests).

- [ ] **Step 6: Commit**

```bash
git add package.json package-lock.json src/domain
git commit -m "feat: add jest harness and local-date utilities"
```

---

### Task 3: Pure compliance domain engine with window modes (TDD)

**Files:**
- Modify: `src/types/index.ts`
- Create: `src/domain/compliance.ts`
- Create: `src/domain/__tests__/compliance.test.ts`

**Interfaces:**
- Consumes: `dates.ts` (Task 2), existing `src/constants/schedule.ts` (`getNextScheduledDeliberation`, `isBlockedDate`, `countEligibleBusinessDays`) and `src/types/index.ts`.
- Produces (exact exports Tasks 4–5 rely on):
  - type `WindowMode = 'rolling' | 'schedule'` (from `src/types/index.ts`)
  - `AppSettings` gains required field `windowMode: WindowMode`; `DEFAULT_SETTINGS.windowMode === 'rolling'`
  - From `src/domain/compliance.ts`:
    - `interface WindowBounds { startStr: string; endStr: string; fullEndStr: string; mode: WindowMode }`
    - `getWindowBounds(settings: AppSettings, fromDate?: Date): WindowBounds`
    - `getBadgeInsInWindow(badgeIns: BadgeIn[], bounds: WindowBounds): BadgeIn[]`
    - `calculateCompliance(badgeIns: BadgeIn[], settings: AppSettings, fromDate?: Date): ComplianceStatus`
    - `getRequiredPace(currentBadgeIns: number, required: number, weeksRemaining: number): number`
    - `getUrgencyLevel(status: ComplianceStatus): 'good' | 'warning' | 'critical'`
    - `hasBadgeInForDate(badgeIns: BadgeIn[], date: string): boolean`
    - `generateId(): string`

- [ ] **Step 1: Add `windowMode` to the types**

In `src/types/index.ts`, add above `AppSettings`:
```ts
export type WindowMode = 'rolling' | 'schedule';
```
Add to `AppSettings` after `windowWeeks`:
```ts
  windowMode: WindowMode; // 'rolling' = last N weeks ending today; 'schedule' = fixed window of the next deliberation cycle
```
Add to `DEFAULT_SETTINGS` after `windowWeeks: 13,`:
```ts
  windowMode: 'rolling',
```
(Existing users are migrated automatically: `loadSettings()` spreads `DEFAULT_SETTINGS` under stored JSON.)

- [ ] **Step 2: Write the failing tests**

Create `src/domain/__tests__/compliance.test.ts`:
```ts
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
```

- [ ] **Step 3: Run tests to verify they fail**

Run: `npm test -- src/domain/__tests__/compliance.test.ts`
Expected: FAIL — cannot find module `../compliance`.

- [ ] **Step 4: Implement `src/domain/compliance.ts`**

```ts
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

  // Project forward over eligible days until the next data pull.
  const dataPullStr = scheduled ? scheduled.dataPull : todayStr;
  const tomorrowStr = toLocalDateString(addDays(fromDate, 1));
  const eligibleDaysRemaining =
    dataPullStr > todayStr ? countEligibleBusinessDays(tomorrowStr, dataPullStr) : 0;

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
```

- [ ] **Step 5: Run tests to verify they pass**

Run: `npm test`
Expected: PASS — both test suites, all tests green.

- [ ] **Step 6: Typecheck**

Run: `npx tsc --noEmit`
Expected: no errors. (`src/utils/compliance.ts` still exists and still compiles; it is removed in Task 4.)

- [ ] **Step 7: Commit**

```bash
git add src/types/index.ts src/domain
git commit -m "feat: pure compliance domain engine with rolling/schedule window modes"
```

---

### Task 4: Swap all consumers to the domain module, delete the old utils

**Files:**
- Modify: `src/screens/DashboardScreen.tsx`
- Modify: `src/screens/HistoryScreen.tsx`
- Modify: `src/components/ComplianceRing.tsx`
- Modify: `src/services/geofence.ts`
- Delete: `src/utils/compliance.ts`

**Interfaces:**
- Consumes: everything Task 3 produced.
- Produces: no module imports `../utils/compliance` anywhere; the `src/utils/` directory is gone.

- [ ] **Step 1: DashboardScreen — switch imports and make the window label dynamic**

In `src/screens/DashboardScreen.tsx` replace:
```ts
import {
  calculateCompliance,
  toDateString,
  hasBadgeInForDate,
  generateId,
  getUrgencyLevel,
  getRequiredPace,
} from '../utils/compliance';
```
with:
```ts
import {
  calculateCompliance,
  hasBadgeInForDate,
  generateId,
  getUrgencyLevel,
  getRequiredPace,
} from '../domain/compliance';
import { todayLocalString } from '../domain/dates';
```
Replace `const today = toDateString(new Date());` with `const today = todayLocalString();`.

Replace the hardcoded window label line
```tsx
<Text style={styles.windowLabel}>13-Week Window</Text>
```
with:
```tsx
<Text style={styles.windowLabel}>
  {settings.windowMode === 'schedule'
    ? 'Official Policy Window'
    : `${settings.windowWeeks}-Week Rolling Window`}
</Text>
```

- [ ] **Step 2: HistoryScreen — switch to window bounds**

In `src/screens/HistoryScreen.tsx` replace:
```ts
import { getWindowStart, generateId, toDateString } from '../utils/compliance';
```
with:
```ts
import { getWindowBounds, generateId } from '../domain/compliance';
import { todayLocalString } from '../domain/dates';
```
Replace:
```ts
  const today = toDateString(new Date());
  const windowStartStr = toDateString(getWindowStart(settings.windowWeeks));
```
with:
```ts
  const today = todayLocalString();
  const bounds = getWindowBounds(settings);
  const windowStartStr = bounds.startStr;
  const windowEndStr = bounds.endStr;
```
Replace both in-window checks (`inWindowCount` filter and the `inWindow` const in `markedDates`) from
`b.date >= windowStartStr && b.date <= today` to
`b.date >= windowStartStr && b.date <= windowEndStr`, and add `windowEndStr` to the two `useMemo` dependency arrays that currently list `windowStartStr`.

- [ ] **Step 3: ComplianceRing — switch import**

In `src/components/ComplianceRing.tsx` replace:
```ts
import { getUrgencyLevel } from '../utils/compliance';
```
with:
```ts
import { getUrgencyLevel } from '../domain/compliance';
```

- [ ] **Step 4: geofence service — switch imports**

In `src/services/geofence.ts` replace:
```ts
import { hasBadgeInForDate, toDateString } from '../utils/compliance';
```
with:
```ts
import { hasBadgeInForDate } from '../domain/compliance';
import { todayLocalString } from '../domain/dates';
```
Replace `const today = toDateString(new Date());` with `const today = todayLocalString();`.

- [ ] **Step 5: Delete the old module**

Run: `rm src/utils/compliance.ts && rmdir src/utils`

- [ ] **Step 6: Verify nothing references the old module, then test + typecheck + bundle**

Run:
```bash
grep -rn "utils/compliance" src App.tsx index.ts || echo "clean"
npm test
npx tsc --noEmit
npx expo export --platform ios && rm -rf dist
```
Expected: "clean", tests PASS, no type errors, export succeeds.

- [ ] **Step 7: Commit**

```bash
git add -A
git commit -m "refactor: consume compliance domain everywhere, drop legacy utils"
```

---

### Task 5: Settings UI — window mechanics toggle

**Files:**
- Modify: `src/screens/SettingsScreen.tsx`

**Interfaces:**
- Consumes: `AppSettings.windowMode` (Task 3).
- Produces: user-visible toggle persisted through existing `onSave` flow. No new exports.

- [ ] **Step 1: Add the segmented control**

In `src/screens/SettingsScreen.tsx`, insert after the "Window size (weeks)" field's closing `</View>`:
```tsx
      <View style={styles.field}>
        <Text style={styles.label}>Window mechanics</Text>
        <View style={styles.segmentRow}>
          <TouchableOpacity
            style={[styles.segment, draft.windowMode !== 'schedule' && styles.segmentActive]}
            onPress={() => update({ windowMode: 'rolling' })}
          >
            <Text
              style={[
                styles.segmentText,
                draft.windowMode !== 'schedule' && styles.segmentTextActive,
              ]}
            >
              Rolling
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.segment, draft.windowMode === 'schedule' && styles.segmentActive]}
            onPress={() => update({ windowMode: 'schedule' })}
          >
            <Text
              style={[
                styles.segmentText,
                draft.windowMode === 'schedule' && styles.segmentTextActive,
              ]}
            >
              Official schedule
            </Text>
          </TouchableOpacity>
        </View>
        <Text style={styles.hint}>
          Rolling: the last {draft.windowWeeks} weeks ending today. Official schedule: the fixed
          attendance window of the next deliberation cycle. Check which one your policy actually
          uses.
        </Text>
      </View>
```
(`TouchableOpacity` is already imported in this file.)

- [ ] **Step 2: Add the styles**

Add to the `StyleSheet.create({...})` object in the same file:
```ts
  segmentRow: {
    flexDirection: 'row',
    gap: 8,
  },
  segment: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    backgroundColor: COLORS.surface,
  },
  segmentActive: {
    borderColor: COLORS.primary,
    backgroundColor: COLORS.primary + '22',
  },
  segmentText: {
    color: COLORS.textMuted,
    fontSize: FONT.sm,
    fontWeight: '600',
  },
  segmentTextActive: {
    color: COLORS.primary,
  },
```

- [ ] **Step 3: Test + typecheck**

Run:
```bash
npm test
npx tsc --noEmit
```
Expected: PASS / no errors.

- [ ] **Step 4: Commit**

```bash
git add src/screens/SettingsScreen.tsx
git commit -m "feat: window mechanics toggle (rolling vs official schedule)"
```

---

### Task 6: EAS iOS pipeline — prepare to the login gate, document the handoff

**Files:**
- Create: `README.md`
- Modify: `eas.json` (only if a doctor/build check demands it — otherwise unchanged)

**Interfaces:**
- Consumes: a green project (Tasks 1–5).
- Produces: a README with dev + release instructions and a parked, one-command user handoff for TestFlight.

- [ ] **Step 1: Confirm the gate**

Run: `npx eas-cli whoami`
Expected: `Not logged in`. (If a login exists, skip the parking step and instead run `npx eas-cli init` followed by `npx eas-cli build --platform ios --profile production`, then stop before `submit` and notify the PM.)

- [ ] **Step 2: Write `README.md`**

```markdown
# RTO Tracker

Personal return-to-office compliance tracker. Logs office badge-ins, measures them
against a configurable policy window (default: 20 days per rolling 13 weeks), and
shows whether you're on pace before the next deliberation date.

Spec: `docs/plans/2026-07-19-rto-tracker-handoff-design.md`
Phase 1 plan: `docs/plans/2026-07-19-phase1-its-real-plan.md`

## Development

```bash
npm install
npm test              # domain unit tests (jest)
npx tsc --noEmit      # typecheck
npx expo start        # dev server (Expo Go or dev client)
```

All policy math lives in `src/domain/` — pure functions, unit tested, no I/O.
Never use `toISOString()` for user-facing dates; use `src/domain/dates.ts`.

## iOS release (TestFlight)

One-time setup, in order:

1. **You (account owner):** run `npx eas-cli login` — Expo account (free tier is fine;
   create one at expo.dev if needed).
2. `npx eas-cli init` — links this repo to an EAS project.
3. `npx eas-cli build --platform ios --profile production` — the first run asks you to
   sign in with your Apple Developer account and provisions certificates automatically.
4. `npx eas-cli submit --platform ios --latest` — uploads the build to TestFlight.
5. In App Store Connect → TestFlight, add yourself as an internal tester and install
   via the TestFlight app.

Subsequent releases: repeat steps 3–4 only.

## Android (later phase)

`npx eas-cli build --platform android --profile preview` produces an installable APK.
```

- [ ] **Step 3: Verify the project still exports for iOS**

Run: `npx expo export --platform ios && rm -rf dist`
Expected: exits 0.

- [ ] **Step 4: Commit**

```bash
git add README.md eas.json
git commit -m "docs: README with dev workflow and TestFlight release runbook"
```

- [ ] **Step 5: Park at the gate and notify the PM**

Send a push notification (PushNotification tool) telling the PM: Phase 1 code work is done and green; to get the TestFlight build they run `! npx eas-cli login` in the session (or `npx eas-cli login` in any terminal in the repo), then Claude finishes `init → build → submit` from there. Include this same instruction in the final session message.

---

## Verification (whole plan)

- `npm test` — all suites green.
- `npx tsc --noEmit` — clean.
- `npx expo-doctor` — clean.
- `npx expo export --platform ios` — bundles.
- `git log --oneline` — one commit per task, trailers present.
- Spec cross-check: R1 protected (banner + urgency logic unit-tested), R3 satisfied (windowMode + defaults pending PM verification), R6 prepared to the login gate; R2/R4 are Phase 2, R5 is Phase 3 by design.
