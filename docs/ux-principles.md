# UX Principles

## 1. Low-friction daily tracking

The app must not require the user to record every transaction.

In simple mode, the primary daily interaction is:

```text
Approximate amount spent today
```

The check-in sheet renders the complete form immediately so its height does not
change while the user answers. Its slider starts at the daily limit, reaches
zero on the left and three daily limits on the right. A manual amount field is
always available for precise input.

In detailed mode, it is one prominent `Add expense` action. The sheet asks for
the amount and shows tap-sized categories with `Other` already selected. The
same sheet lets the user add a personal category. A selected personal category
can be deleted after confirmation when no saved expense references it; the
small built-in set remains available and cannot be deleted.

## 2. Safe daily limit is the hero

The first visible number on the Dashboard must be today's safe daily limit.

Not total balance.
Not charts.
Not categories.

## 3. Approximate is acceptable

The product should openly support approximate input.

Users should not feel that the app becomes useless if they do not track perfectly.

## 4. Balance correction is normal

Updating real balance is not a failure.
It is a normal calibration action.

## 5. No shame

Avoid moralizing copy.

Bad:

```text
You failed today.
```

Good:

```text
Today was over the limit. Tomorrow's limit is now 28.
```

## 6. Show consequences, not judgment

The app should explain:

- what changed,
- why it changed,
- what the new daily limit is.

## 7. Mobile-first

The app is used in small moments.

Critical actions must be easy on a phone:

- check in,
- add a detailed expense,
- correct balance,
- test a purchase.

The one-time inflow sheet may reveal one optional borrowed-money checkbox. When
selected, it reveals a repayment date defaulted to the next recurring income.
The Dashboard itself stays unchanged. Forecast presents the linked repayment as
a normal mandatory event with the standard complete-now confirmation.

The one-time outflow sheet offers `Deduct from financial protection` without
adding another Dashboard action. It shows the exact currently available amount,
defaults off, and rejects an amount above that protection. Copy must explain
that balance and protection decrease while the daily limit remains governed by
the recurring plan and the remaining forecast constraints.

The primary workspace uses three horizontally ordered screens: Dashboard,
Forecast, and Events. Header tabs provide direct selection, and a floating
bottom menu exposes only History and Settings on every screen. Fixed controls
must respect the device safe area and must not cover page content.

The horizontal track must visibly follow the user's finger and smoothly settle
on the nearest screen. Swiping does not change routes. Horizontal navigation
must not interfere with normal vertical scrolling or form controls. The header
shows all three screen names as tabs. Adjacent screens keep a visible spacing
between them while swiping instead of appearing as one continuous surface. A
separate dot marker shows the visual position and exposes the numeric position
to assistive technology.

In simple mode, the day-result and purchase-check actions share one compact row.
Each is a plain button rather than a card, preserving vertical room for status
details in the safe-limit hero.

## 8. Numbers before charts

Charts are secondary.

The user needs clear numbers:

- today limit,
- actual next checkpoint date in the upcoming-event card,
- new limit after purchase.

The upcoming-event card is a compact two-row summary: its heading and date sit
on the first row, while the event title and amount sit on the second. It does
not repeat an event-protection label already represented by the hero plan
status.

Do not put an unlabeled planning-window duration or an aggregate "protected"
amount in the Dashboard hero. A visible plan status should answer whether all
known obligations and the active target fit the forecast. If they do not, show
the first concrete shortfall instead.

The Events screen must distinguish recurring income, recurring mandatory
payments, and target reserves. Do not subtract a target reserve as if it were a
payment, and do not label their combined total as "protected".
Each event row exposes only its edit action. Archive/restore and permanent
deletion live inside the event editor, and permanent deletion keeps an explicit
confirmation step. This keeps rows compact and reduces accidental destructive
actions. Row subtitles do not repeat income or payment when the icon already
communicates the direction; a target reserve uses the short label "Goal". The
active target needs no extra badge in its own row. Goal contribution actions
share one full-width row so they remain predictable on narrow screens. Event
section headings and counts remain visible while only the rows inside their
card scroll, matching the forecast timeline behavior.

Short action feedback must appear in a temporary notification layer at the top
of the viewport. It must not take space inside a card or move page content, and
it should dismiss itself after roughly two seconds. Persistent plan problems
are not temporary notifications: show one concise reason inside the Dashboard
hero card. Keep separate cards only for problems that require an explicit user
action, such as resolving an overdue payment.

Form validation uses the same temporary layer and must not repeat the message
inside the form. Validation notifications use the danger tone and assertive
announcement; each invalid or missing control is also marked with an error
outline and `aria-invalid`.

Amounts must appear as plain numbers. Do not show money symbols or money codes in labels, settings, summaries, forecast rows, or action buttons.
Forecast timeline rows omit the year from their compact dates. Their one-time
completion action uses an accessible check icon at the end of the row rather
than a wide text button; a switch is reserved for persistent on/off settings.
Every row reserves the same action column so its amounts stay aligned even when
the action is unavailable. Activating the icon opens a confirmation sheet, and
the occurrence is completed only after explicit confirmation.

## 9. Privacy is a feature

The product should clearly communicate:

- no bank connection,
- no account required in MVP,
- local data,
- export/import backup.

Email verification and a Plus beta request are separate, explicit actions. The
sign-in form may offer an unchecked request option, but the request is sent only
after verification. An authenticated Free user must also have a visible retry
action. Copy must say that the verified email is sent to the Nuqora team, that
access is granted manually, and that the request does not upload financial data.

## 10. Detailed tracking is opt-in

Do not force exact itemization in simple mode.
In detailed mode, preselect `Other` instead of forcing a category decision.
Do not turn the app into accounting software.

## 11. Calm visual language

Avoid aggressive red-heavy dashboards.
Use warning states sparingly.
The product must feel like a guardrail, not a punishment.

Settings use the same calm, compact card language as the primary screens.
Language and theme need no extra personalization heading; light and dark theme
choices share one row. Backup, advanced rules, and reset actions each live in a
soft flat card. Advanced calculation controls include a short factual note
describing their effect, while internal target selection and unrelated record
statistics stay out of Settings.

## 12. Installable PWA onboarding

The app is installable, but platform-specific installation guidance is not
implemented. It remains outside the current MVP boundary and must not be implied
by the existing first-launch financial onboarding.

## 13. Onboarding and feature guidance

First-launch animation is brief and calm, then remains on its completed
state until the user explicitly starts. Before the required financial setup
form appears, the user must choose a language and light/dark theme in a focused,
non-dismissible step. This prevents the setup form from appearing in an
unfamiliar language. The financial setup form asks only for the current balance
and explains that recurring income and obligations can be configured on the
Events screen. Existing users must not receive first-launch onboarding after a
routine application update.

Feature coachmarks must explain one idea at a time, point to the actual UI
element, and always provide an explicit Close action. While a coachmark is open,
the highlighted element is explanatory only: underlying financial actions stay
blocked to prevent accidental input. Guidance respects reduced-motion settings
and uses the same plain, non-judgmental language as the rest of the product.
