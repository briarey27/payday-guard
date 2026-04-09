# Calculation Rules

## Goal
The engine must calculate how much the user can safely spend today without failing known future obligations.

## Definitions

### Current Balance
Money currently available to the user right now.
For MVP, current balance is derived as:

sum(received incomes up to today)
- sum(all expenses up to today)
- sum(all obligations already due up to today, if the product models them as paid when due)

For simpler MVP v1:
current balance may be entered implicitly by marking past incomes and expenses.

### Planned Future Income
Income events with date >= today and status = planned or received if future-dated.

### Protected Obligations
All obligations that occur between today and the next replenishment boundary and must be considered reserved.

### Replenishment Boundary
By default: the next income date after today.

Optional future enhancement:
use rolling horizon of N days or next 2 income events.

## Core Rule
Safe-to-spend today should never recommend an amount that causes the projected balance to become negative before the next relevant income boundary.

## Base Algorithm

Given:
- current date = D0
- current balance = B0
- future obligations = O
- future incomes = I

### Step 1
Find the next income date D1 after D0.

### Step 2
Calculate obligations due from D0 inclusive until D1 exclusive.
Call this protectedBeforeNextIncome.

### Step 3
Calculate freeCashBeforeNextIncome:

freeCashBeforeNextIncome = B0 - protectedBeforeNextIncome - reserveBuffer

If result < 0, clamp to 0 for daily allowance display, but risk state must become danger.

### Step 4
Calculate daysUntilNextIncome.
By default:
daysUntilNextIncome = differenceInCalendarDays(D1, D0)

If includeTodayInDivision = true, divisor = max(1, daysUntilNextIncome)
Else use adjusted rule later if needed.

### Step 5
Daily safe-to-spend:

dailySafeToSpend = floor_or_round(freeCashBeforeNextIncome / divisor, roundingMode)

## Overspending Behavior
When user logs an expense today:
- current balance decreases,
- free cash decreases,
- remaining daily safe-to-spend for subsequent days is recalculated.

## Affordability Check

Input:
- hypothetical purchase amount X
- check date defaults to today

Simulation:
1. Clone current financial state.
2. Insert hypothetical expense of amount X on check date.
3. Recalculate projected balance day-by-day until next income boundary or forecast horizon.
4. Return:
   - isAffordable
   - remainingFreeCash
   - newDailySafeToSpend
   - firstNegativeDate if any
   - warningLevel
   - explanation text seed

### Affordable
A purchase is affordable if projected balance never becomes negative before the next income boundary.

### Stronger variant
Optional future rule:
A purchase is only affordable if projected balance never becomes negative AND newDailySafeToSpend stays above user minimum threshold.

MVP should expose both:
- technically affordable: yes/no
- practical daily remainder after purchase

## Forecast Horizon
Default forecast horizon = 35 days.

Why:
The engine should detect near-future failures that the next single paycheck view may hide.

## Risk Levels

### safe
- projected balance never negative in forecast horizon
- dailySafeToSpend > 0

### warning
- projected balance non-negative
- but dailySafeToSpend is very low or below configured threshold

### danger
- projected balance becomes negative OR
- current free cash before next income <= 0

## Category Statistics
Expense categories do not affect affordability directly.
They are only used for reporting and insights.

## Demo Scenario
Income:
- 1st: 3000
- 15th: 3000

Obligations:
- 5th: 1000
- 12th: 1000
- 21st: 1000
- 27th: 500

Example:
If after receiving first salary and reserving obligations before next salary the free cash is 1000 and there are 15 days to the next salary, then safe daily spend = 66.66 -> rounded according to settings.

## Edge Cases
1. No future income exists.
   - Use forecast horizon end as boundary.
   - mark warning.

2. Multiple obligations same day.
   - Sum them.

3. Negative free cash.
   - Show 0 daily allowance.
   - set danger state.

4. Purchase exactly exhausts free cash.
   - affordable yes, but warning or danger depending on threshold.

5. Future income earlier than expected changed by user.
   - recompute all projections immediately.

6. User skipped logging some past spending.
   - system can only work from known data.
   - later we may add manual balance correction.

## Future Optional Enhancements
- smoothing across multiple pay cycles
- protected food minimum
- debt prioritization planner
- minimum daily survival threshold
- payday-specific budgeting modes
