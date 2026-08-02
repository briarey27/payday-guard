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
  goal?: SavingsGoalDetails;
  linkedCashMovementId?: string;
  resolvedAt?: string;
  createdAt: string;
  updatedAt: string;
}

interface SavingsGoalDetails {
  initialSavedAmount: number;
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
- For a savings goal, `amount` is the total target and `date` is the target date.
- `goal.initialSavedAmount` is money already kept outside the spendable balance when the goal is created or edited.
- MVP supports one active savings goal per calculation context. Other goals remain visible but do not affect the daily limit unless selected in `settings.activePlanningTargetId`.
- The engine divides the remaining goal amount into monthly contributions. It does not protect the whole goal amount immediately.
- A completed contribution leaves the spendable balance at `resolvedAt` and increases goal progress. A skipped contribution has no balance effect and is redistributed over future target months.
- A goal past its target date remains overdue until completed, edited, archived, or removed.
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
  id: string;
  checkpointId: string;
  occurrenceDate: string;
  status: "completed" | "skipped";
  resolvedAt: string;
  resolutionKind?: "checkpoint_occurrence" | "goal_contribution";
  amount?: number;
  plannedDate?: string;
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
- A monthly savings contribution uses `resolutionKind = "goal_contribution"`,
  fixes its amount at the moment the user completes or skips it, and stores the
  recommended income date in `plannedDate`.
- Goal contribution ids use `${goalId}:goal:${monthStart}`. One goal therefore
  has at most one resolution per calendar month.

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
- Simple-mode UI accepts an estimated spend amount and derives the persisted
  status and delta by comparing it with `dailyLimitSnapshot`.
- Spending above the recurring daily baseline contributes to temporary recovery
  debt until the next recurring income. Spending below that baseline can repay
  existing recovery debt but cannot raise the structural baseline.
- User can edit a check-in.
- Check-ins are estimates, not accounting records.

## Entity: OptionalExpense

Exact expense logging is secondary.

```ts
type ExpenseNecessity = "essential" | "optional" | "harmful" | "unknown";

interface OptionalExpense {
  id: string;
  amount: number;
  date?: string;
  dateTime: string;
  categoryId?: string;
  necessity: ExpenseNecessity;
  dailyLimitSnapshot?: number;
  note?: string;
  createdAt: string;
  updatedAt: string;
}
```

Rules:

- Exact expenses may be used by users who choose detailed mode or save an
  affordability simulation as an expense.
- `date` is the local business date. Legacy records without it fall back to the
  date portion of `dateTime`.
- `dailyLimitSnapshot` captures the allowance at the start of detailed tracking
  for that business date. Every later detailed expense that day reuses it.
- Exact expenses remain optional in simple mode.
- Detailed entry preselects the system `other` category, so category choice does
  not add a required interaction.
- Detailed expenses use the existing strict LIFO undo stack; they do not have a
  separate editing flow.

## Entity: Category

Categories support detailed purchase entry; they are not a budgeting taxonomy
or reporting hierarchy.

```ts
type CategoryKind = "essential" | "optional" | "harmful" | "other";

interface Category {
  id: string;
  name: string;
  kind: CategoryKind;
  isSystem: boolean;
}
```

Bootstrap creates the built-in categories used by the current UI. `Other` is
the default detailed-purchase category. Category kind maps to an expense's
stored `necessity`; it does not alter the safe-to-spend algorithm independently
of the expense amount. The built-in set includes groceries, transport, fun,
household, lunch, sport, beauty, habits, and other. Lunch is classified as
essential, sport and beauty as optional, and habits as harmful. The lunch and
habits categories keep their existing `work_lunch` and `impulse` ids so saved
expense references remain valid when upgrading.

Users may create custom categories. Custom categories use `other` kind because
the UI does not ask the user to classify necessity. They may be deleted only
while no saved expense references them. Built-in categories cannot be edited
or deleted; this preserves a small usable default set and stable historical
references. The retired `takeout` system id remains readable in old data but is
not offered for new detailed expenses.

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
  fundingSource?: "daily_limit" | "financial_protection";
  borrowingRepaymentCheckpointId?: string;
  createdAt: string;
}
```

Rules:

- Dashboard quick actions create cash movements for the current moment.
- Inflows increase the current balance estimate; outflows decrease it.
- Amount must be greater than zero.
- Note is optional; the current cash-movement model has no category field.
- A movement after the latest balance correction affects calculations. A
  movement before that anchor is already represented by the corrected balance.
- One-time outflows with `fundingSource = "daily_limit"` are exact spend records
  for their calendar day and prevent a daily check-in estimate from being
  counted for the same day. Missing legacy values mean `daily_limit`.
- An outflow may use `fundingSource = "financial_protection"` only when its
  amount does not exceed the pre-save `minProjectedSurplus`. It always reduces
  the current balance and forecast protection, but it does not create recovery
  debt or replace the same day's daily check-in.
- Financial protection remains derived forecast surplus, not a separately
  persisted account or mutable envelope balance.
- One-time inflows improve balance and liquidity but never raise the structural
  recurring daily baseline.
- An immediate inflow may represent borrowed money. In that case
  `borrowingRepaymentCheckpointId` links it to one planned, one-time mandatory
  outflow for the full received amount. The repayment checkpoint links back
  through `linkedCashMovementId`.
- Creating borrowed money and its repayment is one atomic action. Undoing that
  newest action removes both records together.
- The repayment date defaults in the UI to the next unresolved recurring
  income, but the user may choose any date from today onward.
- A borrowing repayment remains protected in the forecast until completed,
  rescheduled, archived, or deleted. Completing it early applies the outflow at
  the actual completion timestamp and prevents another deduction on the
  planned date.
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
- The current purchase flow returns a transient simulation and does not
  automatically persist an `AffordabilityCheck` record.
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
- English and Russian are selectable. `es` remains accepted in persisted data
  for compatibility but currently falls back to English and is not selectable.
- Theme affects presentation only and never changes calculation results.
- `simple` uses one approximate daily check-in.
- `detailed` replaces the check-in with individual purchase entry and persists
  exact categorized expenses.

## Entity: GuidanceProgress

Device-local presentation state for first-launch and coachmark campaigns.

```ts
type GuidanceProgressStatus = "completed" | "dismissed";

interface GuidanceProgress {
  id: string;
  campaignId: string;
  version: number;
  status: GuidanceProgressStatus;
  shownAt: string;
  updatedAt: string;
}
```

Rules:

- `id` is `${campaignId}@${version}`.
- A new campaign version can become eligible independently of an older version.
- Guidance progress never participates in financial calculations.
- It is omitted from JSON/CSV export, preserved during JSON import, and cleared
  by a full app reset.

## Derived concepts

- current balance estimate,
- active calculation context,
- daily safe limit,
- projected balance,
- protected reserve,
- active savings contribution and goal progress,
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
