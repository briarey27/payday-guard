# Calculation Rules

## Goal

The calculation engine must determine the maximum safe daily spending limit for the current day without requiring detailed transaction logging.

The engine must protect future financial checkpoints and respect the user's latest known balance.

## Core principle

The engine is not an accounting system.
It is a planning and approximation system.

The source of truth is:

1. latest balance correction,
2. planned and completed financial checkpoints,
3. daily check-in estimates,
4. optional exact expenses.

## Important behavioral rule

The MVP must work even if the user never logs exact expenses.

Daily check-ins and balance corrections are enough for the core product.

## Day model

All calculations use local calendar dates.

For a given day:

1. Inflows are available at the start of the day.
2. Mandatory outflows due that day are protected before discretionary spending.
3. Target reserves due that day must remain protected by the end of that day.
4. Daily discretionary spending is assumed to happen during the day.
5. Check-in for that day confirms an estimated discretionary spend.

## Current balance estimate

The current balance estimate is calculated from the latest `BalanceCorrection`.

Formula:

```text
currentBalanceEstimate = latestBalanceCorrection.amount
  + confirmed inflows after correction up to today
  - confirmed outflows after correction up to today
  - estimated spend from eligible daily check-ins after correction up to today
  - optional exact expenses after correction up to today
```

If no balance correction exists:

- first setup must ask the user for current balance,
- engine must return an incomplete setup state.

Same-day ordering uses timestamps:

- `BalanceCorrection.dateTime` is the anchor timestamp.
- `DailyCheckIn.recordedAt` defines whether a same-day check-in happened before or after the anchor.
- Check-ins with a business `date` before the anchor's local date do not affect the post-anchor estimate, even if recorded later.
- Check-ins with a business `date` after the anchor's local date affect the post-anchor estimate when they are up to today.
- Check-ins with the same business date as the anchor affect the post-anchor estimate only when `recordedAt > latestBalanceCorrection.dateTime`.

## Check-in spend estimate

For each `DailyCheckIn`:

```text
within_limit:
  estimatedSpendAmount = dailyLimitSnapshot

under_limit:
  estimatedSpendAmount = max(0, dailyLimitSnapshot - deltaAmount)

over_limit:
  estimatedSpendAmount = dailyLimitSnapshot + deltaAmount
```

If a day has no check-in:

- do not invent exact spending,
- mark balance confidence as lower,
- ask for balance correction if missed days exceed `missedCheckInGraceDays`.

## Planning window

The planning window determines the period over which the daily limit is calculated.

### Survival mode

Default mode.

Window end = next future inflow checkpoint after today.

Use this when the user mainly wants to reach the next payday.

### Goal mode

Window end = explicitly selected checkpoint date from `settings.activePlanningTargetId`.

Use this when the user wants to reach a target date with a protected amount.

Selection rules:

- Goal mode must use `settings.activePlanningTargetId`.
- On first run only, if no active target is persisted, the app may auto-select the nearest future `target_reserve` or important checkpoint and immediately persist that id.
- After the first-run fallback, do not silently change the active target.
- An important checkpoint means a future checkpoint with `priority = "critical"` or `priority = "high"`.

### Fallback mode

If no future inflow or target exists:

- window end = today + `forecastHorizonDays`,
- risk level must be at least `warning`,
- UI should ask user to add income or target.

## Spending days

Spending days are calendar days from today until the day before the planning window end.

If the window end is today:

- divisor = 1,
- safe limit is based on today's available money after protected events.

If `includeTodayAsSpendDay = true`, today is included.

## Financial checkpoint effects

### Inflow

Adds money to projected balance when it occurs.

Examples:
- salary,
- freelance payment,
- refund,
- gift.

### Outflow

Subtracts money from projected balance when it occurs.

Examples:
- rent,
- loan payment,
- utility bill,
- friend debt repayment.

### Target reserve

Does not necessarily subtract money immediately.
It creates a requirement that the projected balance must be at least that amount by the checkpoint date.

Examples:
- save 500 by June 1,
- keep 1000 emergency buffer by payday,
- have rent money ready by the 25th.

MVP active reserve rules:

- Only one `target_reserve` can be active in a planning window.
- The active target reserve is the checkpoint referenced by `settings.activePlanningTargetId`.
- Other target reserve checkpoints do not affect the daily limit until selected.
- The active target reserve remains protected after its checkpoint date until the user resolves it.
- If the active target reserve date is before today and unresolved, carry it forward as a protected requirement in today's projection.

### Overdue planned outflow

An overdue planned outflow is an outflow occurrence with `date < today` and `status = "planned"`.

Rules:

- Do not auto-complete it.
- Do not treat it as paid unless the user marks it completed.
- Do not silently remove it from protection.
- Keep the amount protected in the projection.
- Set `riskLevel = "danger"`.
- Require user resolution: completed, skipped, rescheduled, or archived.

## Safe daily limit algorithm

The engine should not simply divide total free cash by days if future income arrives inside the window.
That may allow the user to spend money before it exists.

Use a prefix-safe simulation.

### Inputs

- current balance estimate,
- today,
- planning window end,
- future checkpoint occurrences,
- reserve buffer,
- settings.

### Algorithm

1. Generate all dated checkpoint occurrences inside the forecast horizon.
2. Choose the active planning window.
3. For each candidate daily limit, simulate day-by-day:
   - apply inflows,
   - protect/subtract mandatory outflows,
   - reserve the active target amount when due,
   - continue protecting unresolved active target reserve after its date,
   - carry overdue planned outflows as protected requirements,
   - subtract candidate daily discretionary spend for each spending day.
4. Candidate daily limit is valid only if:
   - projected balance never becomes negative,
   - active target reserve is met,
   - reserve buffer remains protected.
5. Return the highest valid daily limit.

Implementation options:

- binary search over candidate limit,
- or compute the minimum allowed prefix ratio directly.

For MVP, binary search is acceptable because the data set is small.

## Daily limit rounding

After calculation:

```text
floor mode:
  round down to 2 decimals

nearest mode:
  round to nearest 2 decimals
```

Never round up in a way that makes a risky scenario appear safe.

## Risk and confidence

```ts
type RiskLevel = "safe" | "warning" | "danger";
type BalanceConfidence = "fresh" | "acceptable" | "stale" | "unknown";
```

`riskLevel` and `balanceConfidence` are separate outputs.
Uncertainty must not be encoded as a risk level.

### safe

- projected balance never negative,
- daily limit is above `lowDailyThreshold`,
- no overdue planned outflow requires resolution.

### warning

- projected balance never negative,
- but daily limit is below `lowDailyThreshold`,
- or no future income exists.

### danger

- projected balance becomes negative,
- or required outflow cannot be paid,
- or active target reserve cannot be met,
- or an overdue planned outflow requires resolution.

### balanceConfidence

Use `balanceConfidence` for estimate quality:

- `fresh`: recent correction or check-in,
- `acceptable`: enough recent check-ins to keep the estimate useful,
- `stale`: balance correction is stale or several recent days have no check-in,
- `unknown`: no balance correction exists.

`balanceConfidence` can coexist with any `riskLevel` in the UI.

## Daily check-in effect

When user saves today's check-in:

1. Store daily limit snapshot.
2. Convert status and delta into estimated spend.
3. Update current balance estimate.
4. Recalculate future daily limit.
5. Show the user how tomorrow's limit changed.

Examples:

```text
Today limit: 40
User selects within_limit
Estimated spend: 40
```

```text
Today limit: 40
User selects under_limit by 15
Estimated spend: 25
Future limit increases slightly
```

```text
Today limit: 40
User selects over_limit by 20
Estimated spend: 60
Future limit decreases
```

## Balance correction effect

When user enters real current balance:

1. Create `BalanceCorrection`.
2. Treat it as the new anchor.
3. Ignore previous estimated drift before that moment.
4. Recalculate daily limit from the corrected reality.

The UI should present this as normal calibration, not as an error.

## Affordability simulation

When user checks a hypothetical purchase:

1. Clone current financial state.
2. Subtract purchase amount on the check date.
3. Recalculate safe daily limit and forecast.
4. Return:
   - technically affordable,
   - practically dangerous,
   - new daily limit,
   - minimum projected surplus,
   - first negative date,
   - explanation.

See `affordability-rules.md`.

## Forecast horizon

Default forecast horizon = 35 days.

The engine should still focus the main daily limit on the active planning window.
Forecast horizon is used to reveal near-future risks.

## Demo scenario

Current balance: 3000
Next income: 15th, amount 3000
Mandatory payments:
- 5th: 1000
- 12th: 1000

If today is 1st and window end is 15th:

```text
protected outflows before next income = 2000
free amount = 1000
spending days = 14 or 15 depending settings
safe daily limit ≈ 66-71
```

The exact result depends on day inclusion settings.

## Edge cases

1. No balance correction exists.
   - return setup incomplete.

2. No future income or target exists.
   - use fallback window,
   - show warning.

3. Multiple checkpoints on the same day.
   - aggregate effects in deterministic order:
     1. inflows,
     2. protected outflows,
     3. active target reserve,
     4. discretionary spending.

4. Negative current balance.
   - allow calculation,
   - risk level danger.

5. Daily limit is zero.
   - show 0,
   - do not hide the reason.

6. Purchase exactly exhausts free capacity.
   - technically affordable,
   - practically dangerous if daily limit falls below threshold or minimum projected surplus is at or below `reserveBuffer`.

7. Missed check-ins.
   - lower balance confidence,
   - ask for correction after grace period.

8. Recurring event falls on invalid day of month.
   - move to last day of that month.

9. User edits past check-in.
   - recalculate from latest balance correction.

10. User completes a checkpoint.
   - update status,
   - recalculate projection.

11. Overdue planned outflow exists.
   - keep amount protected,
   - set risk level to danger,
   - ask the user to mark it completed, skipped, rescheduled, or archived.

12. Multiple target reserves exist.
   - protect only the selected `settings.activePlanningTargetId` target reserve in MVP,
   - leave other target reserves inactive until selected.
