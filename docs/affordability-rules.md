# Affordability Rules

## Purpose

The "Can I afford it?" feature helps the user test a purchase before making it.

This is one of the core product differentiators.

## User question

The user is not asking:

> Do I have this amount on my account?

They are asking:

> If I spend this now, what happens to my daily limit and future obligations?

## Input

Required:

- purchase amount.

Optional:

- purchase date, default = today,
- note,
- category.

## Simulation

1. Clone current financial state.
2. Insert hypothetical immediate outflow for the purchase amount.
3. Recalculate current balance estimate.
4. Recalculate safe daily limit.
5. Recalculate forecast across the calculation horizon and forecast horizon.
6. Return result.

## Output

```ts
interface AffordabilityResult {
  amount: number;
  date: string;
  isTechnicallyAffordable: boolean;
  isPracticallyDangerous: boolean;
  dailyLimitBeforePurchase: number;
  dailyLimitAfterPurchase: number;
  minProjectedSurplusAfterPurchase: number;
  firstNegativeDate?: string;
  affectedCheckpointId?: string;
  message: string;
}
```

## Technically affordable

A purchase is technically affordable if:

- projected balance never goes below 0 inside the calculation horizon,
- mandatory outflows can still be paid,
- the active target reserve can still be met.

## Practically dangerous

A purchase is practically dangerous if it is technically affordable and at least one condition is true:

- `dailyLimitAfterPurchase < settings.lowDailyThreshold`,
- `minProjectedSurplusAfterPurchase <= settings.reserveBuffer`.

`minProjectedSurplusAfterPurchase` is the lowest projected balance surplus after mandatory outflows, active target reserve protection, and daily discretionary spending in the simulated window.

Balance confidence is reported separately. A stale balance should show a confidence warning, but it does not by itself make a purchase practically dangerous.

This distinction is important.

Example:

```text
You can technically buy this, but after that you will have only 3/day across the protected horizon.
```

## Not affordable

A purchase is not affordable if:

- forecast goes negative,
- or a mandatory checkpoint cannot be met,
- or the active target reserve fails.

Example:

```text
No. After this purchase, your balance is projected to go negative on May 12 before the rent payment.
```

## Message rules

Messages must be concrete.

Good:

```text
If you spend 120 now, your daily limit becomes 18 until May 25.
```

```text
This creates a shortfall of 60 on May 20.
```

Bad:

```text
You cannot afford this.
```

```text
Bad financial decision.
```

## User actions after simulation

The result screen should offer:

1. Cancel / close.
2. Save as exact expense.
3. Save as planned purchase, optional future enhancement.

MVP should include at least:

- close,
- save as expense.

## Edge cases

1. Amount is zero or negative.
   - invalid input.

2. No balance correction exists.
   - ask for current balance first.

3. Balance confidence stale.
   - still simulate,
   - show confidence warning separately from practical danger.

4. Purchase date is future.
   - simulate on that date,
   - do not subtract from current balance today.

5. Purchase happens on same day as income.
   - apply income first, then protected outflows, then purchase.

6. Purchase exactly consumes all free capacity.
   - technically affordable,
   - practically dangerous.

7. Purchase leaves projected surplus at or below reserve buffer.
   - technically affordable if no projection goes negative and obligations/reserve are met,
   - practically dangerous because `minProjectedSurplusAfterPurchase <= settings.reserveBuffer`.
