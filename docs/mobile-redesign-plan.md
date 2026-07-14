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
between them with a left or right swipe: the track follows the finger and then
smoothly settles on the selected panel. The header and floating menu do not
move. The header shows both the panel name and its visible position, for example
`Forecast · 2 / 3`.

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

## Product decisions to resolve before later releases

1. Define "free amount" as a precise engine-derived value. Recommended:
   maximum one-time spend now that does not break known requirements in the
   forecast horizon.
2. Decide whether theme means light/dark appearance only or also an accent
   color.
3. Decide whether monthly events must support several days in one template.
4. Define credit data and a transparent score before showing debt priority.

## Credit analysis boundary

Debt analysis is a separate release because it expands the current MVP. A
useful model needs at least:

- outstanding principal;
- monthly payment;
- planned end date;
- APR or another explicit cost input when available.

Without a rate, the app may describe payment burden but must not claim to know
the true cost of a loan. Any priority indicator must show its reasoning.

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

### Release 3: advanced recurrence and debt insight

- Add multi-day monthly recurrence only if confirmed.
- Add debt-specific fields and migrations.
- Add transparent burden/cost calculations and explanations.
- Add comparison and early-payoff priority guidance.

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
