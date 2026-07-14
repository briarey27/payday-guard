# Payday Guard Documentation

This documentation is the source of truth for the MVP.

The product direction is now **check-in-first**, not expense-tracking-first.

Current delivery plan: [mobile redesign](./mobile-redesign-plan.md).

## Core idea

The app answers one question:

> How much can the user safely spend today without breaking mandatory outflows and protected reserves in the current calculation horizon?

A checkpoint can be:
- next payday,
- rent,
- debt payment,
- mandatory bill,
- savings goal,
- custom financial date.

The next payday is an orientation checkpoint, but it does not stop the calculation horizon.
The safe daily limit must still account for mandatory outflows and active reserves later in the current month and forecast horizon.

## Product model

The MVP should not require the user to log every purchase.

Primary interaction:
1. user sets balance and financial checkpoints,
2. app calculates a daily safe limit,
3. user does a short daily check-in,
4. user occasionally corrects real balance,
5. user can test a purchase through "Can I afford it?".

All money amounts are plain numbers. The app does not ask for or display money symbols or money codes; users enter amounts in the unit they already use in daily life.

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
