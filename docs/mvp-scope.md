# MVP Scope

## MVP strategy

Build the smallest product that can test whether users return for a daily financial check-in.

The MVP must prove or disprove this behavioral hypothesis:

> Users will use a simple daily safe limit if the app does not require detailed transaction logging.

## Included in MVP

### Core setup

- Enter current balance.
- Add next income/payday.
- Add mandatory payments.
- Treat first setup income/payday and first protected payment as monthly by default, using the selected dates as the next occurrence and day-of-month template.
- Add optional savings goal.
- Select one active planning target when using goal mode.
- Show saved amount and progress for a savings goal.
- Plan one savings contribution per month, after a suitable income and only
  after mandatory payments remain covered.
- Let the user confirm or skip the current month's contribution.
- Include the pending contribution in the safe daily limit and label a goal as
  hard when the resulting limit is below the configured low-limit threshold.
- Choose daily low-limit threshold.
- Enter all money amounts as plain numbers without money symbols or codes.

### Core calculation

- Calculate safe daily limit.
- Forecast balance until the active checkpoint.
- Show risk level.
- Show balance confidence separately from risk.
- Recalculate after check-ins and balance corrections.
- Keep overdue planned outflows protected and require user resolution.

### Daily check-in

- One check-in per day.
- Three states:
  - within limit,
  - under limit,
  - over limit.
- For under/over, ask approximate delta.
- Store daily limit snapshot.
- Store both business date and `recordedAt`.
- Recalculate future limit.

### Detailed daily tracking

- Let the user opt into detailed tracking in Settings.
- Replace the daily check-in card with one quick "Add expense" action.
- Save an amount and one of the built-in purchase categories.
- Preselect `Other`, so saving a purchase does not require an extra category tap.
- Keep the limit captured at the start of detailed tracking for the business day.
- Subtract each tracked purchase from today's remaining allowance exactly.
- Let the aggregate spend affect the recalculated safe limit for following days.
- Start a fresh daily allowance when the local calendar date changes.
- Use the existing five-action strict LIFO undo stack instead of separate expense editing.

### Balance correction

- User can update real current balance at any time.
- Latest balance correction becomes the new calculation anchor.
- App can ask for correction after missed check-ins.

### Affordability check

- User enters a purchase amount.
- App simulates the purchase.
- App returns:
  - technically affordable: yes/no,
  - new daily limit,
  - first risky date if any,
  - practical warning if remaining daily limit is too low.

### Local-first PWA

- Installable PWA.
- IndexedDB storage.
- Offline-first behavior.
- Export/import JSON backup.
- Read-only CSV export for spreadsheets and external analysis.
- No backend.
- No login.

## Optional but allowed in MVP

- Exact expense logging as a secondary action.
- Simple forecast list.
- Simple history of check-ins and corrections.
- Demo scenario.
- Monthly recurrence for repeated checkpoints.

## Excluded from MVP

- Bank connections.
- Server sync.
- Authentication.
- Push notifications.
- Telegram bot.
- Telegram Mini App.
- Payment system.
- Detailed category analytics.
- Charts-heavy dashboard.
- Debt payoff planner.
- Semi-monthly or custom recurrence.
- AI recommendations.
- Native mobile app.

## MVP screens

After first setup, the phone-first workspace has three primary screens:

1. Dashboard with the safe daily limit, the selected daily tracking action, and affordability check.
2. Forecast with event dates, projected balances, and balance correction.
3. Events with planned checkpoint management.

Settings and History are global bottom sheets available from every primary
screen. All three primary screens stay mounted in one workspace and move inside
a smooth horizontal pager. Swiping does not change the URL.

Settings may store an optional local display name, light/dark theme, language,
and calculation-mode preference. Simple mode uses one approximate daily
check-in. Detailed mode records individual purchases with quick categories.
Theme selection changes only light/dark appearance; accent color customization
is outside the MVP.

## MVP success criteria

The MVP is worth continuing if a small test group shows:

- user can complete setup without help,
- user understands the daily limit,
- user returns at least several times in the first week,
- user uses check-in or balance correction,
- user tries "Can I afford it?",
- user says the app reduced guessing before spending.

## MVP anti-goals

Do not optimize for beautiful reports.
Do not optimize for detailed expense categorization.
Do not optimize for accounting correctness.

Optimize for one behavior:

> The user comes back and checks whether today is safe.
