# Calculation Rules

## Goal

The calculation engine determines the maximum safe daily spending limit for today without requiring detailed transaction logging.

The engine must protect mandatory outflows, the active savings contribution, legacy target reserves, and the configured buffer across the current calculation horizon. It must not calculate an independent allowance only until the next payday.

## Core Principle

The engine is not an accounting system.
It is a planning and approximation system.

The calculation is rebuilt from the latest balance correction, financial
checkpoints and their occurrence resolutions, daily check-ins, exact expenses,
and completed one-time cash movements. This list is not a precedence order:
after the latest correction, exact outflows for a local date replace that day's
approximate check-in estimate.

Daily check-ins and balance corrections are enough for the core product. Exact expenses can improve precision, but the MVP must work without requiring itemized spending.

## Detailed Daily Allowance

Detailed mode separates today's visible remaining allowance from the safe limit
recalculated for future days.

On the first detailed expense for local business date `d`:

```text
dayLimitSnapshot(d) = safeDailyLimit immediately before saving the expense
```

Every later detailed expense on `d` reuses the same snapshot:

```text
dailySafeToSpend(d) = dayLimitSnapshot(d) - sum(detailed expenses on d)
```

Rules:

- do not clamp a negative result; an over-limit amount remains visible,
- do not replace today's remaining amount with the newly recalculated future limit,
- exact expenses still reduce the current balance and therefore affect the safe
  limit calculated for subsequent days,
- when the local business date changes, no previous-day expense is subtracted
  from the new day's allowance,
- `dailySafeLimit` remains the engine-derived baseline; `dailySafeToSpend` is the
  detailed-mode amount shown for today,
- in simple mode, `dailySafeToSpend = dailySafeLimit`.

## Day Model

All calculations use local calendar dates.

For each projected day, apply events in this order:

1. inflows are available at the start of the day,
2. mandatory outflows are protected before discretionary spending,
3. the active savings contribution or legacy target reserve requirement is enforced,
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
subtract from it. A daily-limit cash outflow is exact spend for its calendar
day, so the daily check-in estimate for that day is not counted as well. A
financial-protection-funded outflow still subtracts from balance but does not
replace that day's check-in.

Borrowed money is represented by an immediate one-time inflow linked to a
planned one-time mandatory repayment. The inflow improves current liquidity;
the repayment is protected as an outflow on its selected date. When repayment
shares a date with recurring income, apply the income first and the repayment
before discretionary spending. Do not reduce or rewrite the recurring income
template: the repayment affects only its one selected date.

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

When a savings contribution is completed, subtract its fixed resolution amount
at `resolvedAt` if that timestamp is after the latest balance correction. Remove
the pending planned contribution for that month so it is never deducted twice.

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

For an active savings goal, the total target is divided into monthly
contributions. Only the current unresolved contribution affects today's safe
daily limit; the full goal total is not protected immediately.

The current contribution is:

```text
savedAmount = initialSavedAmount + sum(completed fixed contributions)
remainingAmount = max(0, goal.amount - savedAmount)
remainingPeriods = calendar months from the current month through the target month
currentContribution = ceilToCents(remainingAmount / remainingPeriods)
```

If the current month is already completed or skipped, it is not planned again.
A skip leaves the balance unchanged and increases the amount distributed over
future remaining months.

Choose the earliest planned income in the current month after which the
contribution and all mandatory outflows remain covered until the next income.
If the advance does not meet that condition but the later salary does, schedule
the contribution on the salary date. If no candidate fits, keep the last income
date (or today when there is no future income) as the recommendation and mark
the contribution as `unfunded`; never move it before mandatory payments.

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
  recoveryCap,          // when the current income segment has overspend or one-time outflows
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
  - current active savings contribution, if unresolved
  - active recurring/monthly legacy reserve requirement, if applicable
```

```text
recurringPeriodCap =
  recurringMonthlyNet / daysInCurrentMonth
```

Rules:

- one-time inflows never increase `recurringPeriodCap`,
- a one-time inflow still raises current or projected balance at its actual or
  planned date and can remove a prefix-liquidity shortfall,
- borrowed money follows the same inflow rule while its linked one-time
  repayment independently lowers prefix liquidity on the repayment date,
- one-time outflows do not change the structural recurring cap; they are
  handled by `recoveryCap`, prefix liquidity, and active-target protection,
- before a planned one-time income arrives, prefix liquidity includes it only on
  and after its date; current cash must still survive every earlier prefix,
- after receipt, current balance must represent the money through a correction,
  completed checkpoint, or immediate cash movement,
- a standalone correction or cash inflow improves prefix liquidity but does not
  by itself raise the recurring-period cap,
- if planned one-time income does not arrive, the user should mark it skipped or archived,
- this cap is not enough by itself because it does not know whether the user has enough cash before the next inflow.

If no monthly recurring income exists, omit `recurringPeriodCap` and rely on prefix-safe simulation across the active calculation context and forecast horizon.

### Recovery Cap

The recurring period cap is the structural daily baseline. Spending above that
baseline and one-time outflows create temporary recovery debt inside the current
recurring-income segment.

A completed cash outflow with `fundingSource = "financial_protection"` is
excluded from recorded spend variance and one-time recovery debt. It has
already passed a pre-save affordability check against `minProjectedSurplus`, so
its effect is the lower current balance and lower derived financial protection.
Prefix liquidity, the configured buffer, mandatory obligations, and active
target protection still apply after saving it. Missing legacy funding sources
behave as `daily_limit`.

The segment starts on the latest recurring inflow date and ends when the next
recurring inflow begins. A one-time inflow is not a segment boundary.

For every recorded spend date after the later of the segment start and latest
balance correction:

```text
recordedSpendVariance(date) =
  actual exact spend or check-in estimate
  - rounded recurring daily baseline
```

Exact outflows still replace the check-in estimate for the same date. Missing
dates contribute zero variance: they do not create artificial savings or debt.

Add one-time outflows that belong to the current segment:

- completed one-time checkpoint outflows after the segment/correction boundary,
- planned one-time checkpoint outflows due before the next recurring inflow,
- exact future expenses dated before the next recurring inflow.

```text
recoveryDebt = max(
  0,
  sum(recordedSpendVariance)
  + oneTimeOutflowsBeforeNextRecurringInflow
)
```

```text
recoveryDays =
  calendar days strictly after today and before the next recurring inflow
```

Use a divisor of 1 when no whole recovery day remains, so the current result can
still fall to zero without division by zero.

```text
recoveryCap =
  roundedRecurringDailyBaseline
  - recoveryDebt / max(1, recoveryDays)
```

Rules:

- `recoveryCap` may reduce the daily limit but never raise it above the
  structural recurring cap,
- spending below the structural baseline first repays accumulated recovery debt,
- a one-time inflow neither repays recovery debt nor raises the structural cap,
- on the next recurring inflow date, prior-segment recovery debt is discarded
  and the new segment starts from the structural recurring cap,
- a later balance correction resets earlier recorded spending variance because
  the corrected balance becomes the new source of truth,
- prefix liquidity and risk calculation still protect obligations beyond the
  next income; the recovery boundary does not truncate the forecast horizon.

### Prefix Liquidity Cap

Prefix liquidity is mandatory.
It prevents the engine from allowing spending before future income actually arrives.

For every relevant date `d` from today through the projection horizon:

```text
requiredAvailableByDate(d) =
  currentBalance
  + sum(projected inflows from today through d)
  - sum(projected mandatory outflows from today through d)
  - sum(exact optional expenses from today through d)
  - protectedActiveTargetRequirementAsOf(d)
  - protectedOverdueOutflows
  - settings.reserveBuffer
```

```text
spendDaysCount(d) =
  number of discretionary spend days from today through
  min(d, the active daily-spending end)
```

```text
prefixCap(d) =
  requiredAvailableByDate(d) / max(1, spendDaysCount(d))
```

```text
prefixLiquidityCap =
  minimum prefixCap(d) across all relevant dates
```

Relevant dates include:

- every day in the horizon,
- every income date,
- every mandatory outflow date,
- the active savings contribution date or legacy target reserve date,
- the forecast horizon end.

A candidate daily limit is valid only if the forecast never becomes negative after applying that same daily limit to every spend day.

## Financial Protection Indicator

The Dashboard must show financial protection separately from the safe daily
limit when it covers at least one full month of known recurring mandatory
outflows. The safe daily limit remains the primary number and must not be
replaced by this indicator.

Use the existing forecast result:

```text
financialProtectionAmount = max(0, minProjectedSurplus)
```

Despite its legacy field name, `CalculationSnapshot.minProjectedSurplus` is the
lowest `availableSurplus` inside the calculation horizon: ending balance after
daily discretionary spending and mandatory outflows, less overdue protected
outflows and the active target reserve, but before subtracting
`settings.reserveBuffer`. Risk uses the stricter
`projectedSurplus = availableSurplus - reserveBuffer`.

Estimate how long that protection can cover known recurring mandatory outflows:

```text
knownMandatoryRunwayMonths =
  financialProtectionAmount / recurringMonthlyOutflowTotal
```

Rules:

- calculate the duration only when `recurringMonthlyOutflowTotal > 0`,
- round the displayed duration down to one decimal place,
- treat protection as meaningful only when the unrounded duration is at least one month,
- label the duration as an approximation based on known recurring mandatory payments,
- do not include future income in the duration denominator,
- the displayed amount includes the configured buffer because the underlying
  field is measured before the buffer subtraction; it still is not spendable
  cash,
- do not describe the amount as protected savings or a savings goal,
- do not describe the amount as money available to spend today,
- if there are no recurring mandatory outflows, omit the indicator because its duration cannot be estimated,
- if protection covers less than one full month, omit the indicator,
- the indicator is informational and must not change the daily limit, risk level, or balance confidence.

For the first version, this ratio is intentionally a simple estimate rather
than a separate long-range income-loss simulation. The UI must make clear that
unrecorded living costs are not included.

Dashboard presentation rules:

- the hero card shows the safe daily limit, plan status, and the optional financial protection indicator,
- do not show `protectedAmount` in the hero card because it is an internal aggregate of unlike requirements,
- do not show `planningWindow.daysUntilEnd` in the hero card because the window end is not necessarily the next financial event,
- use `riskLevel = "safe"` to say that the plan works; do not describe a partial amount as "protected",
- when the plan is dangerous, show the first known shortfall with its amount, date, and related event title when available.

### Active Savings Contribution

A savings goal is a target total, not a single expense due immediately. Its
current monthly contribution is represented as a planned outflow on the chosen
income date and participates in prefix liquidity and the recurring period cap.

Goal progress is:

```text
goalProgress = min(goal.amount, initialSavedAmount + completedContributions)
```

Difficulty is derived from the same calculation:

- `unfunded` when the contribution does not fit after mandatory payments even
  with zero discretionary spending,
- `hard` when it fits mandatory payments but the resulting safe daily limit is
  below `settings.lowDailyThreshold`,
- `feasible` otherwise.

The user may complete or skip the current month. Completing reduces spendable
balance and raises progress by the fixed contribution amount. Skipping releases
the current outflow and redistributes the remaining target over later months.

### Legacy Active Target Cap

Only `settings.activePlanningTargetId` is protected in MVP.

A non-savings target reserve is not a normal expense unless the user marks it as
an outflow. It remains a required minimum balance by its date.

For an active target reserve:

- before its date, the forecast must leave at least the target amount by the target date,
- after its date, if unresolved, the amount remains protected,
- inactive target reserves and inactive savings goals must not affect the daily limit.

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
- the comparison is calendar-based and does not currently subtract a
  same-month occurrence already completed early, so it remains an approximate
  schedule view rather than a resolution-aware payoff ledger;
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
- structural recurring income covers recurring outflows and the active monthly
  target contribution,
- daily limit is at or above `lowDailyThreshold`.

### warning

- projected balance never negative,
- but daily limit is below `lowDailyThreshold`,
- or planning is in fallback mode because neither future income nor an active
  target exists.

### danger

- projected balance becomes negative,
- or required outflow cannot be paid,
- or active target reserve cannot be met,
- or recurring outflows plus the active monthly target contribution exceed
  recurring monthly income,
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
2. Compare the entered spend with that snapshot and derive status and delta.
3. Convert the stored status and delta back into estimated spend.
4. Update current balance estimate.
5. Recalculate future daily limit.
6. Show the user how tomorrow's limit changed.

Only one check-in estimate may affect a business date. Editing today's check-in
replaces its status and delta, preserves the original daily limit snapshot, and
must not add another spend estimate. If duplicate records reach the engine from
legacy or imported data, use the latest answer for that date.

Examples:

```text
Today limit: 40
User leaves the initial amount at 40
Stored status: within_limit
Estimated spend: 40
```

```text
Today limit: 40
User enters 25
Stored status: under_limit by 15
Estimated spend: 25
Existing recovery debt decreases, but the limit does not rise above the
structural recurring baseline
```

```text
Today limit: 40
User enters 60
Stored status: over_limit by 20
Estimated spend: 60
Future limit decreases until the next recurring income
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

The engine also returns the first affected checkpoint id when a protected
requirement, rather than a negative ending balance, creates the first risky day.
The current UI accepts only an amount and simulates today, although the engine
contract also supports a future purchase date, note, and category id.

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

Continue the canonical 30-day month with recurring monthly net `600`, which
normally gives a cap of `20`. Add a planned one-time income of `300` on day 10:

```text
recurringPeriodCap = 600 / 30 = 20
```

The one-time income can improve prefix liquidity on and after day 10, but it
does not raise the structural daily limit above `20`. The engine never spends
the future income before it arrives, and the income never becomes part of
recurring monthly income.

After receipt, the income may also raise the Dashboard's approximate financial
protection indicator. That indicator covers only known recurring mandatory
payments; it does not claim that all living costs are covered.

## Required Regression Tests

The engine must cover at least these cases:

1. The two-income / three-outflow monthly example returns 20 on day 5, not 60.
2. The same example does not become negative after day 20 when spending exactly the returned limit.
3. Starting on day 10 with real balance 600 returns about 9.52 when today is included.
4. A one-time income does not increase the recurring cap and does not become
   available to prefix liquidity before its date.
5. A one-time outflow before the next recurring income lowers the recovery cap.
6. Prefix liquidity can keep the limit below the current-month cap until cash
   can safely reach a planned one-time income.
7. Exact expenses and daily check-in on the same day are not double-counted; exact expenses win.
8. Latest balance correction resets previous check-in drift.
9. Same-day correction/check-in ordering uses `recordedAt`.
10. A one-time planned outflow before today creates danger as overdue.
11. A generated monthly occurrence before app start does not create overdue danger.
12. Affordability check uses the same algorithm and returns the new daily limit after purchase.
13. A check-in overspend lowers the recovery cap until the next recurring
    income, then no longer affects the new segment's cap.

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
