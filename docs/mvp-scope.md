# MVP Scope

## Product hypothesis

The MVP tests whether people return for a useful daily spending boundary when
they are not required to log every transaction.

## Implemented scope

### First launch and setup

- Show a first-launch welcome that waits for an explicit start action.
- Require language and light/dark theme selection before financial setup.
- Ask only for the current balance during financial setup.
- Start the financial setup field empty. Require the current balance to be
  entered explicitly, while allowing zero and negative balances.
- Explain that recurring income and obligations can be configured later on the
  Events screen; setup does not require or create financial events.
- Do not seed demo financial data. Bootstrap only settings and built-in expense
  categories.

### Safe-to-spend calculation

- Calculate today's safe daily amount across the full protected horizon.
- Protect mandatory outflows, overdue one-time payments, the configured buffer,
  and the selected reserve or savings contribution.
- Keep the structural daily baseline tied to recurring monthly income and
  obligations: one-time income improves liquidity without raising that baseline.
- Temporarily lower the limit for check-in overspend and one-time outflows until
  the next recurring income starts a new recovery segment.
- Forecast projected balances and expose the first shortfall/risky date.
- Derive risk separately from balance confidence.
- Recalculate after every financial mutation, check-in, exact expense, settings
  change, balance correction, undo, or backup import.

The exact contract belongs to [calculation rules](./calculation-rules.md).

### Daily tracking

Simple mode:

- one check-in per local calendar date;
- one stable amount form with a slider initially set to the day's limit;
- slider bounds from zero to three daily limits, plus manual amount entry;
- derive `within limit`, `spent less`, or `overspent` and the approximate delta
  from the entered amount;
- the day's displayed limit and actual `recordedAt` timestamp are stored;
- an existing check-in is edited rather than duplicated.

Detailed mode:

- replace the check-in card with one `Add expense` action;
- store an exact amount and a category, with `Other` preselected;
- offer a small built-in category set plus user-created categories; allow users
  to add categories and delete custom categories that have no saved expenses;
- keep the allowance captured at the start of that business day;
- subtract today's purchases exactly and allow a negative remainder;
- begin a fresh allowance on the next local date;
- use History undo instead of a separate expense editor.

### Balance and immediate cash movements

- Allow a real-balance correction at any time; the latest correction becomes
  the calculation anchor.
- Derive when a stale estimate should request correction. The current UI shows
  confidence and always offers correction on Forecast, but does not yet render a
  dedicated stale-balance prompt.
- Let the user record an immediate one-time inflow or outflow from the
  Dashboard without requiring a category.
- Let a one-time outflow be explicitly deducted from derived financial
  protection when its amount fits inside the current minimum projected surplus.
  Such an outflow reduces balance and protection without creating daily-limit
  recovery debt or replacing the same day's check-in.
- Let an immediate inflow be marked as borrowed money, choose a repayment date
  defaulted to the next recurring income, and atomically create the linked
  one-time mandatory repayment. Show that repayment in Forecast and allow it
  to be completed early through the normal occurrence action.

### Events and goals

- Create, edit, archive/restore, and permanently delete income, outflow, credit,
  and reserve events.
- Support only one-time and monthly recurrence. One monthly event has one day of
  month; two paydays require two events.
- Complete or skip one generated monthly occurrence without disabling its
  recurring template.
- Keep overdue explicit one-time payments protected until the user completes,
  skips, reschedules, archives, or deletes them.
- Select at most one active reserve/savings target for calculation.
- For an active savings goal, derive progress from the initial saved amount and
  completed fixed contributions, schedule one contribution per month, and let
  the user complete or skip the current contribution.
- For installment loans, compare remaining scheduled payments with the
  user-entered full-payoff amount. Credit cards remain monthly outflows without
  cost analysis or payoff advice.

### Purchase check

- Simulate a positive purchase amount through the same engine used by the main
  plan.
- In the current UI, simulate the purchase for today.
- Show yes/no, the new daily limit, simulated balance, and first negative date
  when one exists.
- Derive technical affordability separately from a technically possible
  purchase that leaves too little daily room or reaches the reserve buffer.
  The engine exposes both values; the current sheet does not yet render a
  dedicated practical-warning message.
- Let the user save the simulated purchase as an exact expense.

### Forecast, history, and undo

- Show current estimated balance and confidence on Forecast.
- Keep the baseline day, financial-event days, exact future expenses, and risk
  transitions while hiding unchanged forecast rows.
- Complete planned inflow/outflow occurrences from Forecast.
- Show up to 10 recent check-ins, corrections, cash movements, exact expenses,
  event resolutions, and savings contributions in the global History sheet.
- Persist at most five undo entries and allow undo only in strict LIFO order.

### Settings, backup, and local-first PWA

- Default the public build to anonymous Free access.
- Allow at most five non-archived financial events in Free. Existing or
  imported over-limit events remain stored and continue to participate in the
  calculation; another event cannot be created or restored until the active
  count is below the limit.
- Keep one calculation engine for Free and Full. Free uses the simple daily
  check-in and hides detailed tracking plus advanced calculation settings.
- Keep identity and entitlement state separate from the local financial
  workspace. Settings includes an optional email-code flow and restores the
  access session at startup when `VITE_ACCESS_API_URL` is configured. With no
  configured access service, the app stays Anonymous Free and makes no access
  request.
- Keep the optional Node.js access API in a separate process and PostgreSQL
  schema. It stores verified email identity, digested codes and sessions, and
  entitlement state only; it has no financial-data endpoint.
- Allow an operator on the server to grant or revoke time-bounded manual beta
  Full access for a verified account. The workflow has no public admin route,
  uses a separate PostgreSQL role, and records every mutation and reason in an
  append-only audit table.
- Let a verified Free account explicitly request Plus beta from the Access
  panel. The request uses the authenticated session, emails the configured
  operator inbox, and never grants the entitlement automatically.
- Provide English and Russian UI selection, light/dark theme, optional local
  display-name compatibility, and simple/detailed mode. The current Settings UI
  exposes simple/detailed selection only when the capability model allows
  detailed tracking. It does not expose display-name editing because the
  product does not visibly address the user by name.
- Keep engine settings in a collapsed advanced card with a short explanation
  for every control. Active-target selection is not exposed there: the current
  target remains an internal calculation setting chosen from the user's goals.
- Keep Settings focused on actions and preferences; do not show record or
  expense statistics there.
- Store financial data in IndexedDB with no backend, login, or network
  dependency for core use.
- Export/import a versioned JSON backup.
- Export a localized, read-only CSV; CSV is never accepted for restore.
- Allow a confirmed full local reset.
- Build as an installable PWA that reloads and accepts financial actions offline
  after assets have been cached.

## Product surfaces

After setup, one phone-first workspace keeps three horizontally ordered screens
mounted:

1. **Dashboard** — safe amount, plan status, daily tracking, purchase check,
   quick cash movement, overdue action card, and next event.
2. **Forecast** — current balance/confidence, significant forecast dates,
   occurrence completion, and balance correction.
3. **Events** — event lifecycle, reserve/savings progress, and factual credit
   details.

Header tabs and horizontal swiping select the screen without changing the URL.
History and Settings are global bottom sheets.

## Known implementation gaps

- Full access cannot yet be activated on the public deployment: the email-code
  backend, protected server sessions, and signed entitlement issuance exist,
  but production PostgreSQL/SMTP/reverse-proxy deployment and client-side
  offline token verification are not implemented. The server-side manual beta
  grant command is ready once the access service is deployed. Production Caddy,
  systemd, environment, PostgreSQL-grant, and temporary umbrella-page artifacts
  are prepared but have not yet been installed on the VPS.
- `shouldAskForBalanceCorrection` is derived, but the UI does not yet show a
  dedicated stale-balance prompt.
- Affordability derives `isPracticallyDangerous` and an affected checkpoint, but
  the sheet currently shows only technical yes/no, new limit, simulated balance,
  and a negative-balance date. A reserve-only risky date and distinct practical
  warning are not visible.
- The installment-loan schedule comparison is calendar-based and does not
  subtract a current-month occurrence completed before its due date.
- The optional display name is present only in assistive header text, not as
  visible personalization.

## Explicitly excluded

- bank connections, server sync, required authentication for core use, or cloud
  backup;
- semi-monthly/custom recurrence templates;
- push notifications, bots, payments, or native apps;
- custom accent themes;
- category analytics, charts-heavy dashboards, or accounting workflows;
- debt ranking, interest reconstruction, or payoff recommendations;
- PWA installation education (the app is installable, but dedicated guidance is
  not implemented).

## Success criteria

The product is worth continuing if users can complete setup without help,
understand the daily amount, return several times in the first week, use daily
tracking or balance correction, try the purchase check, and report less guessing
before spending.
