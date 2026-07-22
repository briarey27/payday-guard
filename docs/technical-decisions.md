# Technical Decisions

## Product architecture

Payday Guard is a local-first, client-only PWA:

- no backend, authentication, bank integration, or server sync;
- no network call is required for core usage after the app shell is cached;
- all financial source data lives in IndexedDB;
- derived calculations are rebuilt from source records rather than persisted as
  a second financial truth.

`AppShell` owns one mobile workspace. Dashboard, Forecast, and Events remain
mounted in a native horizontal CSS scroll-snap track. Header tabs can select a
screen directly; touch scrolling follows browser direction locking and momentum.
The active screen is also represented by a dot marker with an accessible
position count. Screen changes do not navigate or add browser history.

History and Settings are shell-owned global bottom sheets. Every
`BottomSheetModal`, including feature-owned forms, uses a portal into
`document.body`; a fixed overlay must not remain inside the horizontally
scrolling track. Transient notices and guidance overlays follow the same portal
rule.

## Implemented stack

- React 19 and TypeScript
- Vite and vite-plugin-pwa
- React Router (one catch-all application shell)
- Zustand
- Dexie
- Zod for backup validation and migration defaults
- Vitest and Testing Library
- Playwright for explicit end-to-end verification

Date handling uses the local utilities in `src/shared/lib/date.ts`; the current
implementation does not use date-fns. Feature forms currently use controlled
React state rather than React Hook Form.

## Source boundaries

```text
src/
  app/        shell, lazy screens, and Zustand store
  domain/     entities, pure calculation engine, goals, debt, and domain helpers
  storage/    Dexie schema, repositories, migrations, backup, CSV, and app data service
  features/   today, forecast, events, history, settings, and guidance
  shared/     UI primitives, localization, icons, and generic utilities
  styles/     global styles and design tokens
```

Rules:

- calculation logic stays in pure TypeScript domain modules;
- storage orchestration stays out of React components;
- feature controllers connect the store to presentation;
- React components do not duplicate daily-limit, risk, affordability,
  correction, goal-contribution, or debt calculations;
- shared presentation rules belong to [the UI system](./ui-system.md).

## Calculation API

The main public functions are:

```ts
getCurrentBalanceEstimate(input)
getActivePlanningWindow(input)
buildCheckpointOccurrences(input, horizonDays?)
calculateSafeDailyLimit(input)
buildDailyForecast(input)
getRiskState(input)
createFinancialPlan(input)
applyDailyCheckIn(input)
simulatePurchase(input, purchase)
```

`calculateFinancialSnapshot` is a compatibility alias for
`createFinancialPlan`; `checkAffordability` is an alias for `simulatePurchase`.
UI code should consume the complete plan or service result instead of composing
partial engine outputs independently.

## Storage and versions

The current Dexie schema version is 11. Tables are:

- `financialCheckpoints`
- `checkpointOccurrenceResolutions`
- `historyUndoEntries`
- `dailyCheckIns`
- `balanceCorrections`
- `cashMovements`
- `optionalExpenses`
- `affordabilityChecks` (available for optional persistence; current purchase
  simulation is not automatically stored)
- `categories`
- `settings`
- `guidanceProgress`

The JSON backup payload has its own version and is currently version 10. Database
and backup versions are intentionally independent. Import accepts backup
versions 3 through 10, normalizes legacy daily check-ins and recurring template
statuses, then stores the result in the current shape.

JSON is the complete restorable financial backup and includes the undo journal.
Guidance progress is device-local and is not part of the backup. Import replaces
financial app tables but preserves current-device guidance state.

CSV is a read-only normalized export for spreadsheets and analysis:

- localized headers and stable record-type values;
- ISO dates and UTF-8 with BOM;
- quoted fields and apostrophe-prefix protection for formula-like text;
- user-facing financial records, categories, and settings;
- no guidance progress or internal undo journal;
- never accepted by the import control.

A full reset clears financial and guidance tables, after which bootstrap creates
only default settings and built-in categories.

## Domain invariants

- Amounts are unitless plain numbers throughout storage, calculation, and UI.
- Only `none` and `monthly` recurrence are supported. Multiple monthly dates are
  separate checkpoints.
- `riskLevel` and `balanceConfidence` are distinct derived values.
- The latest balance correction is the calculation anchor; later exact records
  override the same day's approximate check-in.
- One-time and recurring completion timestamps are stored separately from their
  planned dates so an event is applied once at the actual time.
- Only the target in `settings.activePlanningTargetId` affects goal mode.
- Savings progress is derived from initial saved money plus completed fixed
  monthly contribution resolutions; no mutable progress total is stored.
- Credit metadata augments a normal monthly outflow and never creates a second
  deduction.
- The phrase “free amount” is reserved for a future engine-derived maximum
  one-time spend. Do not relabel current balance, daily safe limit, or projected
  surplus as free amount.

## Localization

English and Russian are selectable and fully populated. The persisted locale
enum also accepts `es` for compatibility, but Spanish content is not implemented
and currently falls back to English; it is therefore not offered in Settings.

## PWA behavior

vite-plugin-pwa generates the manifest and service worker with automatic update
registration. Static application assets are cached; financial records remain in
IndexedDB. Install education is not currently implemented even though the built
application is installable.

## Verification

Normal code verification uses:

```bash
pnpm lint
pnpm typecheck
pnpm test
pnpm build
```

Calculation changes require unit tests for affected rules and canonical edge
cases. End-to-end tests are not part of routine completion and run only when
explicitly requested. Manual navigation, safe-area, bottom-sheet, offline, and
installation checks live in [Manual QA](./manual-qa.md).

## Future options, not MVP commitments

- cloud backup or synchronization;
- push reminders;
- companion bot;
- native mobile application.
