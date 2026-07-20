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
