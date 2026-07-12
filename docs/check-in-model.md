# Daily Check-In Model

## Purpose

Daily check-in is the main MVP interaction.

It replaces detailed transaction logging with a low-friction approximation.

The goal is not perfect accounting.
The goal is to keep the daily limit useful with minimal user effort.

## User flow

At the end of the day, or when the user opens the app later, show:

```text
How did today go?

[Within limit]
[Spent less]
[Overspent]
```

## States

### within_limit

User says they stayed roughly within the shown daily limit.

Engine behavior:

```text
estimatedSpendAmount = dailyLimitSnapshot
```

UX:

- one tap,
- no amount required,
- positive confirmation.

### under_limit

User says they spent less than the limit.

Ask:

```text
Roughly how much less?
[5] [10] [25] [50] [Other]
```

Engine behavior:

```text
estimatedSpendAmount = max(0, dailyLimitSnapshot - deltaAmount)
```

UX:

- show that tomorrow's limit may improve,
- do not over-celebrate,
- keep the tone calm.

### over_limit

User says they exceeded the limit.

Ask:

```text
Roughly how much over?
[5] [10] [25] [50] [Other]
```

Engine behavior:

```text
estimatedSpendAmount = dailyLimitSnapshot + deltaAmount
```

UX:

- no shame,
- show concrete effect,
- example: "Tomorrow's limit becomes 31 instead of 36".

## One check-in per day

Only one active check-in should exist for a date.

`date` is the business date.
`recordedAt` is the actual event timestamp.

Storage uses a deterministic record id derived from the business date. Saving the
same date again replaces the existing record instead of creating another spend
estimate.

If user changes the answer:

- update the existing check-in,
- keep `dailyLimitSnapshot` unless explicitly recalculating history is required,
- update `recordedAt` when the user changes the check-in,
- recalculate future estimates.

Imported or legacy duplicate records are collapsed by date. The latest answer
wins, while the original `dailyLimitSnapshot` is preserved.

## Daily limit snapshot

A check-in must store the daily limit shown on that day.

Reason:

- future recalculations may change limits,
- the estimate should be based on what the user was actually shown.

## Missing check-ins

If the user misses one day:

- do not punish,
- keep showing today's limit,
- optionally remind them to correct balance.

If the user misses several days:

- show balance confidence warning,
- ask for balance correction,
- do not pretend the estimate is precise.

Recommended copy:

```text
Your balance estimate may be outdated. Update your real balance to make today's limit accurate.
```

## Check-in vs balance correction

Check-in is approximate.
Balance correction is authoritative.

If both exist:

- latest balance correction resets reality,
- check-ins with a business `date` before the correction's local date no longer affect current balance, even if recorded later,
- check-ins with a business `date` after the correction's local date still affect current balance when they are up to today,
- check-ins with the same business `date` as the correction affect current balance only when `recordedAt > BalanceCorrection.dateTime`.

## Check-in vs exact expense

Exact expenses are optional.

For MVP:

- if user logs exact expenses for a day, those can replace or supplement the check-in estimate,
- avoid double-counting exact expenses and check-in estimate for the same day.

Recommended MVP rule:

- a day can have either a daily check-in estimate or exact itemized expenses as the spend source,
- if both exist, exact expenses win and check-in is treated as a habit marker only.

## UX requirements

- Check-in should be available from the Today screen.
- The default path should take one tap.
- Amount entry should be approximate and fast.
- User should never feel they failed the app.
- Show consequence, not judgment.

## Example

Daily limit today: 40.

User selects:

```text
Overspent by 15
```

Stored check-in:

```json
{
  "date": "2026-05-12",
  "recordedAt": "2026-05-12T21:30:00.000Z",
  "status": "over_limit",
  "dailyLimitSnapshot": 40,
  "deltaAmount": 15,
  "estimatedSpendAmount": 55
}
```

The engine subtracts 55 from estimated balance and recalculates tomorrow's limit.
