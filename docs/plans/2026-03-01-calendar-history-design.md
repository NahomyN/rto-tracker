# Calendar-Based History Editing

## Problem
Users need to backfill badge-in history when first adopting the app. The current flat list only supports delete (long-press). There's no way to add past badge-ins except hitting "Badge In" daily.

## Design
Replace the History screen's flat list with a `react-native-calendars` `<Calendar>` month view.

### Interaction
- **Tap a date** to toggle a badge-in on (adds) or off (removes). No confirmation dialog.
- **Future dates** are disabled (greyed out, not tappable).
- **Month navigation** via built-in left/right arrows.

### Visual
- Badge-in dates show a filled dot marker.
- In-window dates use the primary color; outside-window dates use a muted color.
- Dark theme via Calendar `theme` prop matching app's COLORS constants.
- Summary line below calendar: "X of 20 in current window".

### Library
`react-native-calendars` — mature, pure JS, built-in month view with dot markers and theming. Future-proofs for features like agenda view or multi-month scroll.

## Files to Modify
- `package.json` — add `react-native-calendars` dependency
- `src/screens/HistoryScreen.tsx` — replace FlatList with Calendar component
- `src/storage/index.ts` — existing `addBadgeIn()` and `removeBadgeIn()` are sufficient
- `App.tsx` — ensure `onAddBadgeIn` is passed to History screen (currently only Dashboard has it)
