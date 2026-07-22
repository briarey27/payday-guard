# UX Principles

## 1. Low-friction daily tracking

The app must not require the user to record every transaction.

In simple mode, the primary daily interaction is:

```text
Within limit / Spent less / Overspent
```

In detailed mode, it is one prominent `Add expense` action. The sheet asks for
the amount and shows tap-sized categories with `Other` already selected.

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

The primary workspace uses three horizontally ordered screens: Dashboard,
Forecast, and Events. Header tabs provide direct selection, and a floating
bottom menu exposes only History and Settings on every screen. Fixed controls
must respect the device safe area and must not cover page content.

The horizontal track must visibly follow the user's finger and smoothly settle
on the nearest screen. Swiping does not change routes. Horizontal navigation
must not interfere with normal vertical scrolling or form controls. The header
shows all three screen names as tabs. A separate dot marker shows the visual
position and exposes the numeric position to assistive technology.

## 8. Numbers before charts

Charts are secondary.

The user needs clear numbers:

- today limit,
- actual next checkpoint date in the upcoming-event card,
- new limit after purchase.

Do not put an unlabeled planning-window duration or an aggregate "protected"
amount in the Dashboard hero. A visible plan status should answer whether all
known obligations and the active target fit the forecast. If they do not, show
the first concrete shortfall instead.

The Events screen must distinguish recurring income, recurring mandatory
payments, and target reserves. Do not subtract a target reserve as if it were a
payment, and do not label their combined total as "protected".

Short action feedback must appear in a temporary notification layer at the top
of the viewport. It must not take space inside a card or move page content, and
it should dismiss itself after roughly two seconds. Persistent plan problems
are not temporary notifications: show one concise reason inside the Dashboard
hero card. Keep separate cards only for problems that require an explicit user
action, such as resolving an overdue payment.

Amounts must appear as plain numbers. Do not show money symbols or money codes in labels, settings, summaries, forecast rows, or action buttons.

## 9. Privacy is a feature

The product should clearly communicate:

- no bank connection,
- no account required in MVP,
- local data,
- export/import backup.

## 10. Detailed tracking is opt-in

Do not force exact itemization in simple mode.
In detailed mode, preselect `Other` instead of forcing a category decision.
Do not turn the app into accounting software.

## 11. Calm visual language

Avoid aggressive red-heavy dashboards.
Use warning states sparingly.
The product must feel like a guardrail, not a punishment.

## 12. Installable PWA onboarding

The app is installable, but platform-specific installation guidance is not
implemented. It remains outside the current MVP boundary and must not be implied
by the existing first-launch financial onboarding.

## 13. Onboarding and feature guidance

First-launch animation is brief and calm, then remains on its completed
state until the user explicitly starts. Before the required financial setup
form appears, the user must choose a language and light/dark theme in a focused,
non-dismissible step. This prevents the setup form from appearing in an
unfamiliar language. Existing users must not receive first-launch onboarding
after a routine application update.

Feature coachmarks must explain one idea at a time, point to the actual UI
element, and always provide an explicit Close action. While a coachmark is open,
the highlighted element is explanatory only: underlying financial actions stay
blocked to prevent accidental input. Guidance respects reduced-motion settings
and uses the same plain, non-judgmental language as the rest of the product.
