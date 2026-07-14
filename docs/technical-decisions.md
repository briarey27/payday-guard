# Technical Decisions

## Product architecture

MVP is a local-first PWA.

No backend.
No auth.
No bank integrations.
No server sync.

The primary UI is one mobile workspace rendered by `AppShell`. Dashboard,
Forecast, and Events stay mounted as three panels in a translated horizontal
track. `AppShell` owns the active panel and pointer gesture state; changing the
panel does not navigate or write browser history. Settings and History remain
global shell-owned bottom sheets.

## Frontend stack

- React
- TypeScript
- Vite
- React Router
- Zustand
- React Hook Form
- Zod
- date-fns
- Dexie
- vite-plugin-pwa
- Vitest
- Playwright

## Storage

Use IndexedDB through Dexie.

Tables:

- `financialCheckpoints`
- `checkpointOccurrenceResolutions`
- `historyUndoEntries`
- `dailyCheckIns`
- `balanceCorrections`
- `optionalExpenses`
- `cashMovements`
- `affordabilityChecks` optional
- `settings`

## Local-first rules

- App must work offline after first load.
- All financial data is stored locally.
- Export/import JSON is required.
- JSON is the complete restorable backup format. CSV is a read-only normalized
  table for spreadsheets and external analysis; it is not accepted by import.
- CSV uses localized headers, stable record-type values, ISO dates, UTF-8 with
  BOM, and quoted fields. Text cells that could be interpreted as spreadsheet
  formulas are prefixed with an apostrophe.
- CSV includes user-facing checkpoints, occurrence resolutions, one-time cash
  movements, check-ins, balance corrections, optional expenses, affordability
  checks, categories, and settings. It omits the internal undo journal.
- No network call is required for core usage.

## Business logic

All calculation logic must live in pure TypeScript modules.

UI components must not duplicate:

- daily limit calculation,
- risk calculation,
- affordability simulation,
- balance correction logic,
- check-in estimation.

## Suggested source structure

```text
src/
  domain/
    types/
    schemas/
  engine/
    balance/
    checkpoints/
    daily-limit/
    check-in/
    affordability/
    forecast/
    risk/
    __tests__/
  storage/
    db/
    repositories/
    import-export/
  features/
    setup/
    today/
    check-in/
    balance-correction/
    affordability/
    forecast/
    settings/
  shared/
    ui/
    utils/
```

## Engine API target

```ts
getCurrentBalanceEstimate(state): BalanceEstimate
getActivePlanningWindow(state): PlanningWindow
buildCheckpointOccurrences(state, horizonDays): CheckpointOccurrence[]
calculateSafeDailyLimit(state): SafeDailyLimitResult
buildDailyForecast(state): DailyForecastItem[]
applyDailyCheckIn(state, input): DailyCheckInResult
simulatePurchase(state, input): AffordabilityResult
getRiskState(state): RiskState
getBalanceConfidence(state): BalanceConfidence
```

Implementation constraints:

- Persist `settings.activePlanningTargetId` when goal mode is selected or first-run fallback chooses a target.
- Keep `riskLevel` and `balanceConfidence` as separate derived values.
- Support only `none` and `monthly` recurrence in MVP.
- Model same-day check-in/correction ordering with `DailyCheckIn.recordedAt` and `BalanceCorrection.dateTime`.
- Treat overdue planned outflows as danger states that require explicit user resolution.
- Keep presentation preferences in the single local `settings` record. Theme
  and display name must not branch or duplicate engine calculations.
- Persist `calculationMode = "simple"`; expose detailed mode only after its
  calculation rules and migration are implemented.
- Store `FinancialCheckpoint.resolvedAt` only for completed one-time events.
  Recurring templates keep per-occurrence completion timestamps in
  `CheckpointOccurrenceResolution`.

## Amount handling

Amounts are plain numbers across storage, calculation, and UI. Do not add settings, schema fields, labels, symbols, or formatting styles that attach a money unit to an amount. The product assumes the user enters all amounts consistently in the unit they already use.

## Testing requirements

Any change to calculation behavior must include tests.

Test especially:

- check-in effects,
- balance corrections,
- missed check-ins,
- recurring checkpoints,
- same-day events,
- affordability simulation,
- zero and negative balance scenarios.

## Future technical options

Do not implement in MVP, but leave architecture open for:

- Telegram companion bot,
- cloud backup,
- sync,
- push reminders,
- native mobile app.
