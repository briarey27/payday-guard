# Balance Correction Rules

## Purpose

Balance correction allows the user to say:

> This is how much money I actually have right now.

This is essential because the app intentionally avoids bank integrations and detailed transaction tracking.

## Core rule

The latest balance correction is the strongest source of truth.

Daily check-ins are approximations.
Optional expenses are records.
Planned checkpoints are expectations.

But the user's real balance wins.

## When to ask for balance correction

Ask for correction:

1. during first setup,
2. after several missed check-ins,
3. when balance confidence is low,
4. after user says calculations look wrong,
5. before important decisions if data is stale.

Do not ask too often.
This should feel like calibration, not homework.

## UX copy

Good:

```text
Update real balance
```

```text
Make today's limit accurate by entering how much money you have now.
```

Bad:

```text
Your data is wrong
```

```text
You forgot to track expenses
```

## Calculation after correction

When a correction is saved:

1. Create a new `BalanceCorrection` record.
2. Use it as the new anchor.
3. Ignore estimated spending before this anchor for current balance calculation.
4. Apply only newer events after this anchor.
5. Recalculate safe daily limit.

## Correction timestamp

Use `dateTime`, not only date.

Reason:

- a user may correct balance during the day,
- same-day expenses/check-ins after correction should still apply,
- same-day check-in order is determined by `DailyCheckIn.recordedAt` versus `BalanceCorrection.dateTime`.

## Multiple corrections

If multiple corrections exist:

- use the latest one for current balance,
- keep older corrections for history/debugging,
- do not delete old corrections automatically.

## Correction and future checkpoints

Balance correction does not change future planned income or payments.
It only changes the starting balance.

## Correction and check-ins

Check-ins before the latest correction do not affect current balance.
Check-ins after the latest correction do affect current balance.

For same-day events:

- `DailyCheckIn.date` is the business date.
- `DailyCheckIn.recordedAt` is the event timestamp.
- A check-in affects the post-correction estimate only when `recordedAt > BalanceCorrection.dateTime`.

For past business dates:

- a delayed check-in for a date before the correction's local date does not affect the post-correction estimate,
- the correction already represents the user's real balance after that older drift.

## Correction and exact expenses

Exact expenses before the latest correction do not affect current balance.
Exact expenses after the latest correction do affect current balance.

## Balance confidence

The app should derive a confidence state:

```ts
type BalanceConfidence = "fresh" | "acceptable" | "stale" | "unknown";
```

Suggested rules:

- fresh: correction or check-in within last 1 day,
- acceptable: no correction but check-ins are recent,
- stale: several missed days,
- unknown: no correction exists.

This confidence should be shown gently, not as an error.

## Example

Latest correction:

```text
May 1, 09:00 — balance = 1000
```

After that:

```text
May 1 check-in estimated spend = 40
May 2 check-in estimated spend = 50
```

Current balance estimate:

```text
1000 - 40 - 50 = 910
```

If user corrects balance on May 3:

```text
May 3, 10:00 — balance = 870
```

New anchor = 870.
Old estimate drift no longer matters.
