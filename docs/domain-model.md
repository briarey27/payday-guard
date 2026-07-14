# Domain Model

## Principle

The domain is built around **financial checkpoints**, **daily check-ins**, and **balance corrections**.

Exact expenses are optional.
They must not be the center of the model.

All amount fields are unitless numbers. The app does not store or render money symbols or money codes; the user enters amounts in the unit they already use.

## Entity: FinancialCheckpoint

A dated financial event or target that affects the safe daily limit.

```ts
type CheckpointKind =
  | "income"
  | "mandatory_payment"
  | "debt_payment"
  | "rent"
  | "bill"
  | "saving_goal"
  | "custom";

type CheckpointEffect =
  | "inflow"
  | "outflow"
  | "target_reserve";

type CheckpointStatus = "planned" | "completed" | "skipped" | "archived";

type Recurrence = "none" | "monthly";
```

Fields:

```ts
interface FinancialCheckpoint {
  id: string;
  title: string;
  kind: CheckpointKind;
  effect: CheckpointEffect;
  amount: number;
  date?: string;
  dayOfMonth?: number;
  recurrence: Recurrence;
  status: CheckpointStatus;
  debt?: DebtDetails;
  resolvedAt?: string;
  createdAt: string;
  updatedAt: string;
}
```

Credit obligations use:

```ts
type DebtDetails =
  | {
      productType: "installment_loan";
      payoffAmount: number;
      plannedEndDate: string;
    }
  | {
      productType: "credit_card";
    };
```

Rules:

- `income` normally has `effect = "inflow"`.
- rent, bills, debt payments, and mandatory payments normally have `effect = "outflow"`.
- A credit obligation has `kind = "debt_payment"`, `effect = "outflow"`,
  monthly recurrence, and uses `amount` as its monthly payment. The optional
  `debt` block distinguishes a fixed-schedule loan from a credit card.
- A fixed-schedule loan requires the current full-payoff amount quoted by the
  bank and the planned final payment date.
- A credit card has no fixed payoff schedule in this model. It remains a monthly
  obligation and receives no cost estimate.
- Debt insight does not infer a cost rating, payoff priority, or exact bank interest.
- savings goals normally have `effect = "target_reserve"`.
- A target reserve does not necessarily mean money leaves the account on that date. It means the engine must keep that amount protected by that date.
- MVP supports one active `target_reserve` per calculation context. Other target reserve checkpoints are inactive unless selected in `settings.activePlanningTargetId`.
- The active target reserve remains protected after its date until the user resolves it.
- An unresolved active target reserve with a past date is carried forward as a protected requirement.
- Monthly recurrence with `dayOfMonth` generates dated occurrences inside the calculation horizon.
- If the selected day does not exist in a short month, use the last day of that month.
- MVP supports only `none` and `monthly` recurrence. One monthly checkpoint has
  exactly one `dayOfMonth`; a salary paid on the 1st and 15th or a loan paid on
  the 10th and 25th is modeled as two independent monthly checkpoints.
- Do not implement `semi_monthly` or `custom` recurrence in MVP.
- Overdue planned outflows are not auto-completed. If an outflow occurrence date is before today and status is `planned`, the engine must keep it protected and surface danger until the user marks it completed, skipped, rescheduled, or archived.
- Completing a one-time inflow or outflow early sets its status to `completed`
  and stores the actual completion timestamp in `resolvedAt`. The event affects the
  current balance at that timestamp and must not run again on its planned date.
- A recurring checkpoint remains an active template until archived. Completing or
  skipping one monthly occurrence must not change the template status.

## Entity: CheckpointOccurrenceResolution

A status override for one generated recurring occurrence.

```ts
interface CheckpointOccurrenceResolution {
  id: string; // `${checkpointId}:${occurrenceDate}`
  checkpointId: string;
  occurrenceDate: string;
  status: "completed" | "skipped";
  resolvedAt: string;
}
```

Rules:

- Resolution status applies only to the matching generated occurrence.
- Other monthly occurrences remain `planned`.
- A completed occurrence is applied to the current balance at `resolvedAt`, even
  when it was paid before `occurrenceDate`.
- The completed occurrence is not applied again on its original due date.
- Archiving the parent checkpoint disables the complete recurring template.
- Deleting a checkpoint also deletes its occurrence resolutions.

## Entity: BalanceCorrection

The user-entered truth about current available money.

```ts
type BalanceCorrectionReason =
  | "initial_setup"
  | "manual_correction"
  | "missed_checkins"
  | "real_balance_changed";

interface BalanceCorrection {
  id: string;
  amount: number;
  dateTime: string;
  reason: BalanceCorrectionReason;
  note?: string;
  createdAt: string;
}
```

Rules:

- The latest correction is the calculation anchor.
- The engine applies only newer check-ins, exact expenses, and completed events after the latest correction.
- Balance correction is more authoritative than estimated daily check-ins.

## Entity: HistoryUndoEntry

A persisted inverse patch for actions shown in Forecast history.

Rules:

- Keep at most five entries.
- Undo is strict LIFO: only the newest entry can be reverted.
- Reverting removes the newest undo entry and exposes the previous one.
- Undo itself does not create another undo entry or redo state.
- Supported actions are balance corrections, daily check-ins, exact expenses,
  cash movements, one-time checkpoint resolutions, and recurring occurrence
  resolutions.
- A previous entity value is restored when the action replaced data; otherwise
  the entity created by the action is deleted.

## Entity: DailyCheckIn

A low-friction daily interaction that approximates spending without transaction logging.

```ts
type DailyCheckInStatus = "within_limit" | "under_limit" | "over_limit";

interface DailyCheckIn {
  id: string;
  date: string;
  recordedAt: string;
  status: DailyCheckInStatus;
  dailyLimitSnapshot: number;
  deltaAmount?: number;
  estimatedSpendAmount: number;
  note?: string;
  createdAt: string;
  updatedAt: string;
}
```

Rules:

- One active check-in per calendar date.
- `date` is the business date being checked in.
- `recordedAt` is the event timestamp and defines ordering against same-day balance corrections and exact expenses.
- `dailyLimitSnapshot` stores the limit shown to the user for that date.
- `within_limit` means the engine estimates spending as exactly `dailyLimitSnapshot`.
- `under_limit` means estimated spending is `dailyLimitSnapshot - deltaAmount`, clamped to 0.
- `over_limit` means estimated spending is `dailyLimitSnapshot + deltaAmount`.
- User can edit a check-in.
- Check-ins are estimates, not accounting records.

## Entity: OptionalExpense

Exact expense logging is secondary.

```ts
type ExpenseNecessity = "essential" | "optional" | "harmful" | "unknown";

interface OptionalExpense {
  id: string;
  amount: number;
  dateTime: string;
  categoryId?: string;
  necessity: ExpenseNecessity;
  note?: string;
  createdAt: string;
  updatedAt: string;
}
```

Rules:

- Exact expenses may be used by users who want more precision.
- Exact expenses should not be required for the app to be useful.
- MVP UI must not force category selection.

## Entity: CashMovement

A one-time inflow or outflow that has already happened and should immediately
change the estimated balance.

```ts
type CashMovementDirection = "inflow" | "outflow";

interface CashMovement {
  id: string;
  direction: CashMovementDirection;
  amount: number;
  dateTime: string;
  note?: string;
  createdAt: string;
}
```

Rules:

- Dashboard quick actions create cash movements for the current moment.
- Inflows increase the current balance estimate; outflows decrease it.
- Amount must be greater than zero.
- Category and note are optional; the simple mode must not require either.
- A movement after the latest balance correction affects calculations. A
  movement before that anchor is already represented by the corrected balance.
- One-time outflows are exact spend records for their calendar day and prevent
  a daily check-in estimate from being counted for the same day.
- Cash movements appear in History and participate in the existing five-step
  strict LIFO undo stack.

## Entity: AffordabilityCheck

A stored or derived simulation result.

```ts
interface AffordabilityCheck {
  id: string;
  amount: number;
  dateTime: string;
  isTechnicallyAffordable: boolean;
  isPracticallyDangerous: boolean;
  dailyLimitBeforePurchase: number;
  dailyLimitAfterPurchase: number;
  minProjectedSurplusAfterPurchase: number;
  firstNegativeDate?: string;
  message: string;
  createdAt: string;
}
```

Rules:

- Storing affordability checks is optional in MVP.
- The calculation result must come from the engine, not from UI code.

## Entity: Settings

```ts
type RoundingMode = "floor" | "nearest";

type AppTheme = "light" | "dark";

type AppLocale = "en" | "ru" | "es";

type CalculationMode = "simple" | "detailed";

type MissedCheckInPolicy =
  | "warn_only"
  | "ask_for_balance_correction";

interface Settings {
  id: "default";
  displayName?: string;
  locale: AppLocale;
  theme: AppTheme;
  calculationMode: CalculationMode;
  activePlanningTargetId?: string;
  reserveBuffer: number;
  lowDailyThreshold: number;
  forecastHorizonDays: number;
  roundingMode: RoundingMode;
  includeTodayAsSpendDay: boolean;
  missedCheckInGraceDays: number;
  missedCheckInPolicy: MissedCheckInPolicy;
  createdAt: string;
  updatedAt: string;
}
```

Default values:

```ts
const defaultSettings = {
  displayName: undefined,
  locale: "en",
  theme: "light",
  calculationMode: "simple",
  activePlanningTargetId: undefined,
  reserveBuffer: 0,
  lowDailyThreshold: 10,
  forecastHorizonDays: 35,
  roundingMode: "floor",
  includeTodayAsSpendDay: true,
  missedCheckInGraceDays: 2,
  missedCheckInPolicy: "ask_for_balance_correction"
};
```

Rules:

- `displayName` is optional, local-only, and trimmed before saving.
- Theme affects presentation only and never changes calculation results.
- `simple` is the only enabled calculation mode until the detailed algorithm is
  specified and implemented.
- `detailed` may be shown as unavailable in Settings but must not be persisted
  through the current UI.

## Derived concepts

- current balance estimate,
- active calculation context,
- daily safe limit,
- projected balance,
- protected reserve,
- risk level,
- check-in estimate,
- balance confidence.

## Risk and confidence

Risk and uncertainty are separate derived concepts:

```ts
type RiskLevel = "safe" | "warning" | "danger";
type BalanceConfidence = "fresh" | "acceptable" | "stale" | "unknown";
```

`riskLevel` describes whether known obligations, target reserves, and buffers can be met.
`balanceConfidence` describes how trustworthy the current balance estimate is.

## Legacy mapping

Old entities can map to the new model:

- `IncomeEvent` -> `FinancialCheckpoint` with `effect = "inflow"`.
- `Obligation` -> `FinancialCheckpoint` with `effect = "outflow"`.
- `Expense` remains optional as `OptionalExpense`.
