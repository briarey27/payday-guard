# Mobile Redesign Plan

## Goal

Rebuild Payday Guard around three phone-first screens while preserving the
product's main promise: show how much the user can safely spend today.

The redesign is split into small releases so navigation work, storage changes,
and calculation changes can be verified independently.

## Target navigation

The primary workspace is one application surface with three horizontally
ordered panels:

1. Dashboard.
2. Forecast.
3. Events.

All three panels stay mounted inside one horizontal track. The user moves
between them with a left or right swipe using native CSS scroll snapping: the
track follows the finger with browser momentum and then settles on the selected
panel. Swipes may begin on buttons or inside vertical scroll areas; the browser
locks the gesture to its dominant axis, so taps and vertical scrolling keep
their native behavior. The header and floating menu do not move. The header
shows both the panel name and its visible position, for example `Forecast · 2 / 3`.

A floating bottom menu is visible on every primary screen. It has exactly two
actions:

- Settings.
- History.

Both actions open an animated bottom sheet owned by `AppShell`.

## Screen responsibilities

### Dashboard

The Dashboard is limited to frequent daily actions:

- safe daily limit;
- current balance and protected/free context;
- "Can I afford it?";
- one daily check-in, editable after saving;
- one-time income and expense actions in a later release.

Detailed purchase logging and required categories stay out of the simple mode.

### Forecast

The Forecast shows significant financial dates from today through the forecast
horizon:

- inflow and outflow events;
- balance after each event date;
- daily limit between event dates;
- direct "Complete now" action for a specific occurrence;
- balance correction below the forecast.

Events on the same date are grouped visually but remain individually
actionable. Completing a recurring occurrence must not disable its template or
apply it again on the original date.

### Events

The Events screen owns management of planned financial checkpoints:

- create;
- list;
- edit;
- reschedule;
- archive or delete;
- distinguish inflow, outflow, reserve, and future debt types.

Release 1 keeps the existing recurrence rule: one monthly checkpoint has one
day of month. Multiple paydays are represented by multiple checkpoints.

## Global panels

### History

Move the existing history list out of Forecast and into a global bottom sheet.
Preserve the persisted five-step strict LIFO undo behavior and inline row undo
icons.

### Settings

Keep settings in a global bottom sheet. Planned additions:

- optional display name;
- theme selection;
- language selection;
- calculation mode (`simple` or future `detailed`);
- full reset;
- versioned JSON backup import/export;
- read-only CSV export.

The detailed calculation mode must not be selectable until its behavior is
specified and implemented.

JSON is the restorable full backup format. CSV is for external reading and
analysis, not for restoring the database.

## Resolved product decisions

1. "Free amount" means the maximum one-time spend now that keeps the forecast
   non-negative and does not break mandatory outflows, the reserve buffer, or
   an active target reserve over the calculation horizon. It must come from the
   same affordability and engine rules as the rest of the product. Until the
   engine exposes this dedicated value, the UI must not substitute current
   balance, minimum projected surplus, or the daily limit under this label.
2. Theme selection in the current MVP means light/dark appearance only. Accent
   color customization is outside the current scope.
3. One monthly event has exactly one day of month. Salary on the 5th and 20th,
   or loan payments on the 10th and 25th, are stored as two independent events.
   Multi-day monthly templates are not planned for MVP.
4. Debt insight stays factual; it does not show a score or payoff priority.
5. PWA installation guidance will be designed as a separate onboarding task.
   It is intentionally excluded from the current UI stabilization stage.

## Credit analysis boundary

Debt analysis is limited to a factual comparison for fixed-schedule loans. It
needs:

- monthly payment;
- planned end date;
- current full-payoff amount quoted by the bank.

The app compares remaining scheduled payments with the full-payoff amount and
labels the result as a potential difference. It does not call it total
overpayment and does not classify a loan as expensive or normal. Credit cards
remain monthly obligations without cost analysis because they do not have a
fixed payment schedule.

## Delivery stages

### Release 1: mobile information architecture

- Add a single-surface swipe pager with three mounted panels.
- Keep the header and floating menu stationary while the panel track moves.
- Add the floating two-action menu.
- Move History to a global bottom sheet.
- Add Events screen using the existing checkpoint model and actions.
- Move balance correction to Forecast.
- Remove event management and upcoming-event lists from Dashboard.
- Keep calculation and storage behavior unchanged.

### Release 2: operational actions and preferences

- Add a unified persisted one-time cash movement model for inflows/outflows.
- Add quick Dashboard actions. The first Release 2 slice covers persistence,
  calculation, History, undo, backup migration, and the mobile input UI.
- Add display name, theme UI, and calculation-mode preference. The second
  Release 2 slice persists these preferences and keeps detailed mode visible but
  unavailable until its calculation rules are implemented.
- Add read-only CSV export as one normalized UTF-8 table. This slice exports
  user-facing financial records, categories, and settings, while keeping JSON
  as the only restorable format and omitting the internal undo journal.
- Generalize "Complete now" to monthly and one-time inflow/outflow occurrences.
  One-time events store a separate actual completion timestamp;
  target reserves remain protected goals rather than immediate cash movements.

### Release 3: debt insight

- Keep multiple monthly dates as separate events; do not add a multi-day
  recurrence template.
- Add debt-specific fields and migrations. The first slice stores product type,
  full-payoff amount, and planned end date in backup version 10.
- Add a transparent comparison for fixed-schedule loans: remaining payments,
  their total, full-payoff amount, and potential difference.
- Treat credit cards as monthly obligations without cost analysis.
- Do not add automatic cost ratings or early-payoff priority guidance.

## Verification

Every release must pass:

- relevant unit tests;
- engine canonical scenarios;
- zero free cash;
- negative free cash;
- multiple obligations on one day;
- no future income;
- `pnpm lint`;
- `pnpm typecheck`;
- `pnpm test`;
- `pnpm build`.

Normal verification does not run E2E tests. Mobile swipe, safe-area spacing,
bottom-sheet motion, keyboard navigation, and backup import receive manual QA.
