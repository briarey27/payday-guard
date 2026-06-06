# Payday Guard Documentation

This documentation is the source of truth for the MVP.

The product direction is now **check-in-first**, not expense-tracking-first.

## Core idea

The app answers one question:

> How much can the user safely spend today to reach the next important financial checkpoint?

A checkpoint can be:
- next payday,
- rent,
- debt payment,
- mandatory bill,
- savings goal,
- custom financial date.

## Product model

The MVP should not require the user to log every purchase.

Primary interaction:
1. user sets balance and important financial checkpoints,
2. app calculates a daily safe limit,
3. user does a short daily check-in,
4. user occasionally corrects real balance,
5. user can test a purchase through "Can I afford it?".

## Documentation priority

When files conflict, use this priority order:

1. `vision.md`
2. `mvp-scope.md`
3. `calculation-rules.md`
4. `check-in-model.md`
5. `balance-correction-rules.md`
6. `affordability-rules.md`
7. `domain-model.md`
8. `ux-principles.md`
9. `technical-decisions.md`

## Important implementation rule

Do not build a classic budgeting app.
Do not make expenses, categories, charts, or statistics the center of the product.

The MVP is successful only if the user can understand and use the app without becoming a bookkeeper.
