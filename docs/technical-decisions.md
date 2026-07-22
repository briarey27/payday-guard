# Technical Decisions

## Product architecture

MVP is a local-first PWA.

No backend.
No auth.
No bank integrations.
No server sync.

The primary UI is one mobile workspace rendered by `AppShell`. Dashboard,
Forecast, and Events stay mounted as three panels in a native horizontal CSS
scroll-snap track. `AppShell` owns the active panel state while the browser owns
touch direction locking, momentum, and settling; changing the panel does not
navigate or write browser history. Nested vertical scrollers allow horizontal
pan gestures to reach the workspace. Settings and History remain global
shell-owned bottom sheets.

Every `BottomSheetModal`, including a sheet opened by a mounted panel, renders
through a portal into `document.body`. A fixed overlay must not remain inside
the horizontally scrolling track because the viewport would clip and offset it
with its panel. The portal also keeps inactive-panel `inert` state away from the
open sheet.

Transient action feedback follows the same portal rule. Success and action-error
messages render into a shared fixed viewport attached to `document.body`, above
the application and modal layers, then dismiss automatically. Persistent risk
explanations remain normal content and belong inside the Dashboard hero rather
than the transient notification viewport.

Onboarding and feature coachmarks follow the same portal rule. Their targets use
stable `data-guide-anchor` ids rather than stored coordinates. The guidance
controller owns surface activation, scrolling, target measurement, campaign
priority, and one-at-a-time presentation. See `docs/guidance-system.md`.

## Frontend stack

The presentation layer follows the shared component and token rules documented
in `docs/ui-system.md`.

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
- `guidanceProgress` for device-local onboarding and coachmark state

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
- Keep one day of month per monthly checkpoint. Multiple monthly payment or
  income dates are separate checkpoints, not a multi-day recurrence template.
- Model same-day check-in/correction ordering with `DailyCheckIn.recordedAt` and `BalanceCorrection.dateTime`.
- Treat overdue planned outflows as danger states that require explicit user resolution.
- Keep presentation preferences in the single local `settings` record. Theme
  and display name must not branch or duplicate engine calculations. The MVP
  theme preference is light/dark only; accent color customization is out of
  scope.
- Reserve the term "free amount" for an engine-derived maximum one-time spend
  that preserves a non-negative forecast, mandatory outflows, the reserve
  buffer, and the active target reserve. Do not relabel the daily safe limit,
  current balance, or minimum projected surplus as this value.
- Persist `calculationMode` as either `simple` or `detailed`. Detailed expenses
  store a local business date and the day's limit snapshot; the engine derives
  today's remaining allowance without duplicating calculations in React.
- Store `FinancialCheckpoint.resolvedAt` only for completed one-time events.
  Recurring templates keep per-occurrence completion timestamps in
  `CheckpointOccurrenceResolution`.
- Reuse `CheckpointOccurrenceResolution` for one fixed savings-goal decision
  per month. `resolutionKind = "goal_contribution"` distinguishes it from a
  generated checkpoint occurrence and keeps completion/skip actions inside the
  existing local backup and strict LIFO undo path.
- Keep goal progress derived from `FinancialCheckpoint.goal.initialSavedAmount`
  plus completed fixed contribution resolutions. Do not persist a second
  mutable progress total.
- Keep credit metadata inside an optional `FinancialCheckpoint.debt` value.
  `amount` remains the single monthly outflow used by the engine, so debt insight
  cannot duplicate the payment in safe-to-spend calculations.
- Distinguish fixed-schedule loans from credit cards. Compare a fixed loan's
  remaining scheduled payments with the bank-quoted full-payoff amount; do not
  estimate credit-card cost from its monthly obligation.
- Show factual amounts and an approximation warning. Do not assign
  "expensive/normal" labels or recommend a payoff order.
- Backup payload version 10 adds the optional debt value. Older checkpoints and
  backups remain valid regular events without debt insight.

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
