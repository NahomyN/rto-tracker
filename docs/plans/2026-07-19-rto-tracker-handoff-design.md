# RTO Tracker — Product Spec & Delivery Plan

**Date:** 2026-07-19
**Roles:** User is product manager (high-level intent, policy verification, milestone acceptance). Claude owns all technical decisions, implementation, and delivery operations.

## Product Definition

A personal return-to-office compliance tracker. It answers three questions at a glance:

1. **Where do I stand?** Badge-in days logged vs. required, within the current policy window.
2. **Am I on track?** A prominent warning state when the projected total misses the requirement, showing the deficit.
3. **What do I have to do?** The attendance cadence needed from today to hit the number by the next deliberation date.

The user logs office days with one tap, prompted by a geofence nudge when near the office. Missed days are backfilled on a calendar. The app is the user's personal estimate — it does not integrate with any employer system.

## Requirements

Validated with the PM on 2026-07-19:

- **R1 — Status at a glance.** Dashboard shows days logged, days required, pace, and projection. The off-target state (projected shortfall) must be visually prominent and show the size of the deficit. This is a protected requirement: it survives every redesign.
- **R2 — Nudge + one-tap logging.** When the user enters the office geofence, a notification fires. Logging today takes one tap — ideally an action button on the notification itself. Calendar backfill covers misses. No fully passive auto-logging.
- **R3 — Configurable policy with a verified default.** The policy engine (required days, window length, window mechanics, deliberation schedule) is fully configurable. It ships with a default of 20 required days per rolling 13-week window with periodic deliberation checkpoints. **The default is pending PM verification against the real employer policy** — the PM will confirm the exact numbers and window mechanics at work.
- **R4 — Silent data durability.** Badge-in history survives phone loss, upgrade, and reinstall without any user-visible account or sign-in. Platform-native silent backup (iCloud on iOS, Google auto-backup on Android) plus a manual JSON export/import as belt-and-suspenders.
- **R5 — What-if projections.** The user can model a weekly cadence ("Tue/Wed/Thu from here on") and see the projected landing vs. the deliberation date, plus a required-pace readout ("you need 2.1 days/week from today").
- **R6 — Distribution order: iOS first.** Dogfood channel is TestFlight on the PM's iPhone (Apple Developer Program membership is active). App Store listing follows once the product proves out. Google Play comes later; the PM's Android phone serves as a secondary test device in the interim.

## Non-Goals (standing)

- **PTO/holiday logic — never.** The employer's required-day count already accounts for time off. The policy engine must not grow exemption or proration features.
- **Passive auto-logging.** The app never infers a badge-in without a user tap.
- **Employer system integration.** No imports from badge systems, portals, or email.
- **Accounts or backend.** All data is device-local plus platform backup. No server.

## Approach Decision

Three approaches were considered:

- **A — Harden the existing Expo app, deliver in phases (chosen).** The codebase is small, sane TypeScript; Expo covers both store targets from one codebase and supports EAS cloud iOS builds from a Windows dev machine; nothing in the nudge-and-tap loop exceeds Expo's capabilities.
- **B — Rebuild native (Swift/Kotlin).** Marginally better background reliability, but discards working code, doubles per-platform work, and delays first install by weeks. Rejected.
- **C — Web/PWA.** Mobile browsers cannot do background geofencing, which kills the core daily loop. Rejected.

## Delivery Phases

### Phase 1 — "It's real"
Standalone app on the PM's iPhone via TestFlight, with history backfilled.

- Put the project under git (done at spec time).
- Extract compliance math into a pure domain module (`src/domain/`) with unit tests covering rolling-window edges, week boundaries, and deliberation-date handling. The math is the product; it must be provably correct.
- Verify Settings can express the policy uncertainty (window mechanics configurable, not just parameters).
- Stand up EAS cloud builds; wire Apple credentials; ship to TestFlight.

**Milestone:** the PM logs real days for a week on a standalone install, no dev tools involved.

### Phase 2 — "It's dependable"
The nudge loop and data durability, production-grade.

- Geofence nudge verified on the physical iPhone: background location ("Always") permission flow, notification with a **Log today** action button, behavior through iOS background execution limits.
- Fallback scheduled reminder for days the geofence never fires.
- Silent backup: iCloud-based on iOS (exact mechanism chosen in the implementation plan), Android auto-backup config for the later Play build. Manual JSON export/import on the Settings screen.

**Milestone:** arriving near the office fires the nudge; logging is one tap from the lock screen; uninstall → reinstall restores history.

### Phase 3 — "It's smart"
The what-if planner (R5): cadence scenarios, projected landing vs. deliberation date, required-pace readout, integrated with the off-target warning.

**Milestone:** one glance answers "am I on track" and "what cadence do I need."

### Phase 4 — "It's a product" (parked until the PM activates it)
App Store listing (privacy policy, background-location review justification), Google Play release, home-screen widget. Known risk, accepted now: both stores scrutinize background-location apps; the nudge mechanism may need store-specific adaptation.

## Architecture

- **Stack:** Expo (upgraded to the current SDK at Phase 1 start), React Native, TypeScript. No backend.
- **Domain:** `src/domain/compliance.ts` — pure functions, no I/O, unit-tested with Jest. Screens consume it; nothing else computes policy math.
- **Storage:** AsyncStorage with a schema version field and forward migrations, so backup restores from older app versions never corrupt state.
- **Services:** `expo-location` geofencing, `expo-notifications` with notification actions, `expo-task-manager` for background tasks.
- **Build/delivery:** EAS cloud builds (an Expo account is required; free tier suffices — confirmed or created at Phase 1 start). TestFlight for dogfood distribution.

## Risks

| Risk | Mitigation |
| --- | --- |
| iOS background geofence unreliability or permission friction | Test on the actual device early in Phase 2; fallback scheduled reminders |
| Policy default is wrong until verified | Engine fully configurable; PM verifies at work; correction is a settings change, not a code change |
| Store review of background location (Phase 4) | Accepted and deferred; adaptation planned when phase activates |
| Expo SDK drift (app untouched since March) | SDK upgrade is the first Phase 1 task, before feature work |

## Operating Model

- Claude decides stack, tooling, and architecture without consultation.
- The PM hears from Claude when a milestone is installable or when a product-level tradeoff needs a PM call.
- Escalation triggers: anything that changes scope, costs money beyond existing accounts, or alters the daily-loop UX.
