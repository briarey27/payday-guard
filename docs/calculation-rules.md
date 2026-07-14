# Calculation Rules

## Goal

The calculation engine determines the maximum safe daily spending limit for today without requiring detailed transaction logging.

The engine must protect mandatory outflows, the active target reserve, and the configured buffer across the current calculation horizon. It must not calculate an independent allowance only until the next payday.

## Core Principle

The engine is not an accounting system.
It is a planning and approximation system.

The source of truth is:

1. latest balance correction,
2. planned and completed financial checkpoints,
3. daily check-in estimates,
4. optional exact expenses,
5. completed one-time cash movements.

Daily check-ins and balance corrections are enough for the core product. Exact expenses can improve precision, but the MVP must work without requiring itemized spending.

## Day Model

All calculations use local calendar dates.

For each projected day, apply events in this order:

1. inflows are available at the start of the day,
2. mandatory outflows are protected before discretionary spending,
3. the active target reserve requirement is enforced,
4. hypothetical purchase is applied, if simulating affordability,
5. daily discretionary spending is applied.

## Current Balance Estimate

The current balance estimate starts from the latest `BalanceCorrection`.

If no balance correction exists:

- first setup must ask the user for current balance,
- the engine must return an incomplete setup state.

Formula:

```text
currentBalance = latestBalanceCorrection.amount
  + completed/confirmed inflows after the anchor and up to today
  - completed/confirmed outflows after the anchor and up to today
  - spend estimates after the anchor and up to today
```

Spend estimates must not double-count check-ins and exact expenses:

- group spend by local calendar day,
- if exact expenses exist for a day, exact expenses win for that day,
- otherwise use that day's `DailyCheckIn.estimatedSpendAmount`,
- ignore check-ins and exact expenses before the latest balance correction.

One-time cash movements after the latest balance correction are applied at
their timestamp. Inflows add to the current balance estimate and outflows
subtract from it. A cash outflow is exact spend for its calendar day, so the
daily check-in estimate for that day is not counted as well.

Same-day ordering uses timestamps:

- `BalanceCorrection.dateTime` is the anchor timestamp,
- `DailyCheckIn.recordedAt` defines whether a same-day check-in happened before or after the anchor,
- check-ins with a business `date` before the anchor's local date do not affect the post-anchor estimate, even if recorded later,
- check-ins with a business `date` after the anchor's local date affect the post-anchor estimate when they are up to today,
- check-ins with the same business date as the anchor affect the post-anchor estimate only when `recordedAt > latestBalanceCorrection.dateTime`.

Recurring occurrences before the latest balance correction must not be applied to the current balance. The correction already represents real current money.

When a recurring outflow is completed early, subtract it at the occurrence
resolution timestamp (`resolvedAt`) if that timestamp is after the latest balance
correction. Do not subtract it again on the planned occurrence date.

When a one-time inflow or outflow is completed early, apply it at the
checkpoint's `resolvedAt` timestamp if that timestamp is after the latest balance
correction. Do not apply it again on the original checkpoint date.

Undoing the latest history action restores or removes the affected source entity
before recalculating the balance, limit, risk, and forecast. Undo never applies a
compensating financial event because that would leave drift in the source data.

## Occurrence Generation

Build projected checkpoint occurrences from today through the calculation horizon.

The horizon must include:

- every day through `today + settings.forecastHorizonDays`,
- at least every day through the end of the current calendar month,
- all mandatory outflows and active reserves inside that period.

Supported recurrence values:

- `recurrence = "none"`,
- `recurrence = "monthly"`.

Monthly checkpoint status is resolved per generated occurrence. A completed or
skipped occurrence does not disable later months. Only archiving the parent
checkpoint removes the recurring template from future calculations.

For a monthly checkpoint, generate one occurrence for each month in the horizon. If `dayOfMonth` does not exist in a month, use that month's last day.

Past generated monthly occurrences must not automatically become overdue just because the user started using the app after that date. In MVP, overdue danger is inferred only from explicit one-time planned outflows with `date < today`, or from persisted unresolved occurrences if such a model is added later.

## Planning Modes

### Survival Mode

Survival mode is the default mode.

Survival mode shows the next payday as an orientation checkpoint, but the calculation horizon must still include all mandatory outflows and reserves inside the current month and forecast horizon.

The next payday is useful for UI copy and short-term liquidity checks. It is not the end of the safe-spend calculation when monthly recurring income exists.

The engine must not return a local "you can spend everything until the next income" allowance. Money from the first half of the month must be reserved for obligations in the second half if the second half would otherwise go negative.

### Goal Mode

Goal mode exists when `settings.activePlanningTargetId` references a planned checkpoint.

The active target reserve is protected by its date and remains protected after that date until resolved.

Selection rules:

- Goal mode must use `settings.activePlanningTargetId`,
- on first run only, if no active target is persisted, the app may auto-select the nearest future `target_reserve` and immediately persist that id,
- after the first-run fallback, do not silently change the active target.

### Fallback Mode

If no future inflow or active target exists:

- calculate across the forecast horizon,
- risk level must be at least `warning`,
- UI should ask the user to add income or a target.

## Spending Days

Spending days are the dates where daily discretionary spending is applied.

If `includeTodayAsSpendDay = true`, include today.
If it is false, start from tomorrow.
If a divisor would be 0 for a same-day decision, use 1.

In monthly survival mode:

- the recurring period cap divides by the number of days in the current month,
- the prefix liquidity cap divides each prefix by the number of spend days from today through that prefix date.

## Safe Daily Limit Algorithm

The safe daily limit is the minimum of independent caps:

```text
safeDailyLimit = max(0, min(
  recurringPeriodCap,   // when monthly recurring income exists
  prefixLiquidityCap,   // always required
  activeTargetCap       // when an active target reserve exists
))
```

If a cap does not apply, omit it from `min(...)`.

Then apply the configured rounding mode without rounding upward into an unsafe result.

### Recurring Period Cap

When monthly recurring income exists, compute a normalized monthly cap.

```text
recurringMonthlyNet =
  sum(monthly recurring inflows)
  - sum(monthly recurring outflows)
  - active recurring/monthly reserve requirement, if applicable
```

Adjust the current month with one-time events dated in the current month:

```text
currentMonthOneTimeNet =
  sum(one-time inflows dated in the current month)
  - sum(one-time mandatory outflows dated in the current month)
  - one-time active target reserve due in the current month, if selected
```

```text
recurringPeriodCap =
  (recurringMonthlyNet + currentMonthOneTimeNet) / daysInCurrentMonth
```

Rules:

- one-time income affects only the month where its date belongs,
- one-time income must not be treated as recurring in future months,
- one-time income dated earlier in the current month still belongs to the current month,
- if that income did not actually arrive, the user should mark it skipped or archived,
- already received income should also be reflected in the current balance,
- this cap is not enough by itself because it does not know whether the user has enough cash before the next inflow.

If no monthly recurring income exists, omit `recurringPeriodCap` and rely on prefix-safe simulation across the active calculation context and forecast horizon.

### Prefix Liquidity Cap

Prefix liquidity is mandatory.
It prevents the engine from allowing spending before future income actually arrives.

For every relevant date `d` from today through the projection horizon:

```text
requiredAvailableByDate(d) =
  currentBalance
  + sum(projected inflows from today through d)
  - sum(projected mandatory outflows from today through d)
  - protectedActiveTargetRequirementAsOf(d)
  - protectedOverdueOutflows
  - settings.reserveBuffer
```

```text
spendDaysCount(d) =
  number of discretionary spend days from today through d
```

```text
prefixCap(d) =
  requiredAvailableByDate(d) / max(1, spendDaysCount(d))
```

```text
prefixLiquidityCap =
  minimum prefixCap(d) across all relevant dates
```

Relevant dates must include:

- every day in the horizon, or at least every checkpoint date plus month end,
- every income date,
- every mandatory outflow date,
- the active target reserve date,
- the forecast horizon end.

A candidate daily limit is valid only if the forecast never becomes negative after applying that same daily limit to every spend day.

### Active Target Cap

Only `settings.activePlanningTargetId` is protected in MVP.

A target reserve is not a normal expense unless the user marks it as an outflow. It is a required minimum balance by its date.

For an active target reserve:

- before its date, the forecast must leave at least the target amount by the target date,
- after its date, if unresolved, the amount remains protected,
- inactive target reserves must not affect the daily limit.

## Financial Checkpoint Effects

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

Credit obligations remain normal monthly outflows for safe-to-spend
calculation. Their extra debt fields explain the obligation but do not create a
second deduction.

## Credit Schedule Estimate

For a fixed-schedule loan with a current full-payoff amount and planned final
payment date, the UI may show a transparent comparison:

```text
remainingPaymentCount = monthly occurrences from today through plannedEndDate
remainingPaymentsTotal = monthlyPayment * remainingPaymentCount
potentialDifference = max(0, remainingPaymentsTotal - payoffAmount)
scheduleShortfall = max(0, payoffAmount - remainingPaymentsTotal)
```

Rules:

- call the result "potential difference", not total loan overpayment;
- this is an approximate comparison, not an amortization schedule or a promise
  of savings;
- the current month counts only when its payment occurrence has not passed;
- if the end date is already past, remaining payments are zero;
- a positive shortfall means the entered payment/end date cannot cover the
  entered payoff amount and must be shown as inconsistent data;
- fees, insurance, and bank payoff terms may change the actual result and must
  be mentioned in the explanation;
- do not show payoff priority, "expensive/normal", or another cost rating;
- credit cards remain monthly outflows but receive no cost estimate because
  their payment, term, grace period, and future spending are not fixed.

### Target Reserve

Does not necessarily subtract money immediately.
It creates a requirement that projected balance must be at least that amount by the checkpoint date.

Examples:

- save 500 by June 1,
- keep 1000 emergency buffer by payday,
- have rent money ready by the 25th.

## Overdue Planned Outflows

An overdue planned outflow is an explicit one-time outflow with `date < today` and `status = "planned"`.

Rules:

- do not auto-complete it,
- do not treat it as paid unless the user marks it completed,
- do not silently remove it from protection,
- keep the amount protected in the projection,
- set `riskLevel = "danger"`,
- require user resolution: completed, skipped, rescheduled, or archived.

Generated monthly occurrences before app start must not create overdue danger by themselves.

## Daily Limit Rounding

After calculation:

```text
floor mode:
  round down to 2 decimals

nearest mode:
  round to nearest 2 decimals only when it does not round upward into an unsafe result
```

Never round up in a way that makes a risky scenario appear safe.

## Risk and Confidence

```ts
type RiskLevel = "safe" | "warning" | "danger";
type BalanceConfidence = "fresh" | "acceptable" | "stale" | "unknown";
```

`riskLevel` and `balanceConfidence` are separate outputs.
Uncertainty must not be encoded as a risk level.

### safe

- projected balance never negative,
- no overdue outflow requires resolution,
- daily limit is above `lowDailyThreshold`.

### warning

- projected balance never negative,
- but daily limit is below `lowDailyThreshold`,
- or no future income exists.

### danger

- projected balance becomes negative,
- or required outflow cannot be paid,
- or active target reserve cannot be met,
- or an unresolved overdue explicit outflow exists.

### balanceConfidence

Use `balanceConfidence` for estimate quality:

- `fresh`: recent correction or check-in,
- `acceptable`: enough recent activity to keep the estimate useful,
- `stale`: balance correction is stale or several recent days have no check-in,
- `unknown`: no balance correction exists.

`balanceConfidence` can coexist with any `riskLevel`.
Never encode stale balance as `riskLevel = "danger"` by itself.

## Daily Check-In Effect

When user saves today's check-in:

1. Store daily limit snapshot.
2. Convert status and delta into estimated spend.
3. Update current balance estimate.
4. Recalculate future daily limit.
5. Show the user how tomorrow's limit changed.

Only one check-in estimate may affect a business date. Editing today's check-in
replaces its status and delta, preserves the original daily limit snapshot, and
must not add another spend estimate. If duplicate records reach the engine from
legacy or imported data, use the latest answer for that date.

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

## Balance Correction Effect

When user enters real current balance:

1. Create `BalanceCorrection`.
2. Treat it as the new anchor.
3. Ignore previous estimated drift before that moment.
4. Recalculate daily limit from the corrected reality.

The UI should present this as normal calibration, not as an error.

## Affordability Simulation

`simulatePurchase` must clone the state, insert a hypothetical one-time outflow on the purchase date, and run the same safe daily limit algorithm again.

Return:

- `dailyLimitBeforePurchase`,
- `dailyLimitAfterPurchase`,
- `isTechnicallyAffordable`,
- `isPracticallyDangerous`,
- `minProjectedSurplusAfterPurchase`,
- `firstNegativeDate`, if any,
- concrete explanation message.

A purchase is technically affordable if, after inserting the purchase and recalculating daily limit, projected balance never goes below zero, all mandatory outflows can still be paid, and the active reserve remains protected.

A purchase is practically dangerous if it is technically affordable but either:

- `dailyLimitAfterPurchase < settings.lowDailyThreshold`,
- or `minProjectedSurplusAfterPurchase <= settings.reserveBuffer`.

See `affordability-rules.md`.

## Forecast Horizon

Default forecast horizon = 35 days.

The engine uses the forecast horizon to reveal near-future risks and to calculate the prefix liquidity cap.

In survival mode with monthly recurring income, forecast must apply the same safe daily limit across the visible horizon. It must not drop discretionary spend to zero after the next payday, and it must not restart the allowance independently between income dates.

The calculation horizon must include at least the current calendar month even when `forecastHorizonDays` is shorter.

Goal mode remains focused on the selected active checkpoint, but forecast should still reveal known near-future risk.

## Canonical Monthly Example

Monthly income:

- day 5: 1000,
- day 20: 1000.

Monthly mandatory outflows:

- day 19: 100,
- day 25: 1100,
- day 27: 200.

Month length: 30 days.

```text
total monthly income = 2000
total monthly mandatory outflows = 1400
monthly free amount = 600
recurringPeriodCap = 600 / 30 = 20
```

If today is day 5 and current balance after income is 1000:

```text
recurringPeriodCap = 20
prefix liquidity before day 20 is only a cap, not the final answer
final daily limit = 20
```

The engine must not return 60 or 900 available before day 20.
Money from the first half of the month must be reserved for obligations in the second half.

If today is day 10 and the user enters real current balance = 600:

```text
future income this month = 1000 on day 20
future mandatory outflows this month = 100 + 1100 + 200 = 1400
remaining cash pool through month end = 600 + 1000 - 1400 = 200
remaining spend days, if today is included = 21
prefixLiquidityCap = 200 / 21 = 9.52
recurringPeriodCap = 20
final daily limit = min(20, 9.52) = 9.52
```

## One-Time Income Example

If a one-time income of 500 is added in the current month:

- it increases the current month's normalized free amount,
- it affects only the month where its date belongs,
- it must not become recurring income for future months,
- it appears in prefix liquidity only on or after its date.

Do not allow spending one-time income before it arrives unless current balance already covers that earlier prefix safely.

If the one-time income is dated in the next month, it is not added to the current month's recurring period cap.

## Required Regression Tests

The engine must cover at least these cases:

1. The two-income / three-outflow monthly example returns 20 on day 5, not 60.
2. The same example does not become negative after day 20 when spending exactly the returned limit.
3. Starting on day 10 with real balance 600 returns about 9.52 when today is included.
4. A one-time income in the current month increases the monthly cap but does not become spendable before its date.
5. Exact expenses and daily check-in on the same day are not double-counted; exact expenses win.
6. Latest balance correction resets previous check-in drift.
7. Same-day correction/check-in ordering uses `recordedAt`.
8. A one-time planned outflow before today creates danger as overdue.
9. A generated monthly occurrence before app start does not create overdue danger.
10. Affordability check uses the same algorithm and returns the new daily limit after purchase.

## Edge Cases

1. No balance correction exists.
   - return setup incomplete.

2. No future income or target exists.
   - use forecast horizon,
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

11. Overdue explicit one-time planned outflow exists.
   - keep amount protected,
   - set risk level to danger,
   - ask the user to mark it completed, skipped, rescheduled, or archived.

12. Multiple target reserves exist.
   - protect only the selected `settings.activePlanningTargetId` target reserve in MVP,
   - leave other target reserves inactive until selected.
