# Manual QA Checklist

Use this checklist before calling the check-in-first MVP done.

## Setup

- Open the app in a fresh browser profile.
- Confirm IndexedDB contains only bootstrap settings and built-in categories, not
  demo financial records.
- Confirm the welcome remains visible after its animation until the explicit
  start action is selected.
- Confirm a non-dismissible sheet asks only for English/Russian language and
  light/dark theme before the financial form appears.
- Confirm the app then asks for current balance.
- Confirm the form has no income, payment, or reserve fields and explains that
  recurring income and obligations can be configured on Events.
- Enter current balance.
- Confirm no financial events are created during setup.
- Confirm the Dashboard becomes available.
- Confirm the safe-limit coachmark appears once after setup and blocks the
  underlying action until closed.

## Dashboard

- Confirm today's safe daily limit is the most prominent number.
- Confirm plan state and, when eligible, the approximate mandatory-payment
  runway are visible without relabeling them as spendable money.
- Confirm affordability and daily check-in remain the primary actions.
- Confirm risk state is visible but not aggressive.
- Save a one-time income and confirm current balance, daily limit, and Forecast update.
- Save a one-time expense and confirm the same values recalculate downward.
- Confirm neither quick action requires a category.
- Open History and undo the latest movement; confirm the previous calculation returns.

## Mobile workspace

- Confirm the primary screen order is Dashboard, Forecast, Events.
- Drag left and right and confirm the panel follows the finger before settling.
- Start swipes on a button and inside each vertical scroll area; confirm horizontal
  movement changes panels while taps and vertical movement keep their normal behavior.
- Confirm the header tabs, position marker, and floating menu do not move with
  the panel track.
- Confirm mostly vertical gestures do not change screens.
- Confirm swiping does not change the URL or browser history.
- Confirm the selected header tab follows the active screen, the visible dot
  marker follows it, and assistive text exposes `1 / 3`, `2 / 3`, or `3 / 3`.
- Select each header tab and confirm it scrolls to the matching screen.
- Confirm arrow keys switch screens when the main workspace has focus.
- Confirm the floating menu has only Settings and History.
- Confirm the menu respects the phone safe area and does not block the final form action while scrolled to the bottom.
- Open and close both global sheets and confirm they animate in and out from the
  bottom.

## Preferences

- In a local `pnpm dev` session, switch the dev plan between Free and Full and
  confirm detailed tracking, advanced settings, and the event limit update
  immediately; reload and confirm the selection persists.
- Confirm a production build does not show the dev plan switch.
- Save an optional display name and confirm it is included in the stationary
  header's assistive text.
- Switch between English and Russian and confirm the shell, active sheet, and
  primary screens update.
- Switch to dark theme, save, close Settings, and confirm every primary screen and bottom sheet uses it.
- Reload the app and confirm the selected theme and display name persist.
- Confirm simple calculation mode is selected.
- Select detailed calculation mode, save, reload, and confirm it remains selected.
- Switch back to simple mode and confirm the daily check-in returns.
- Export and re-import JSON, then confirm the preferences are restored.

## Events screen

- Swipe to the third screen, open Add event, and confirm the bottom sheet opens
  inside the current viewport rather than over the first screen.
- Create monthly inflow and outflow events.
- Create a one-time reserve event.
- Edit an event and confirm Forecast recalculates.
- Archive and restore an event.
- Delete an event and confirm its occurrence resolutions are deleted too.
- Confirm inflow, outflow, and reserve cards use distinct calm accents.
- Create a fixed-schedule credit obligation with monthly payment, full-payoff
  amount, and final payment date.
- Confirm its monthly payment affects Forecast exactly once like another outflow.
- Confirm the Events card shows remaining payments, their total, full-payoff
  amount, and potential difference without an expensive/normal rating.
- Enter a payment/end date whose scheduled total is below the payoff amount and
  confirm the card asks to check the data instead of showing a negative difference.
- Create a credit-card obligation and confirm it affects Forecast but shows no
  cost analysis.
- Edit, archive, restore, export, and import the credit; confirm its debt details persist.

## Daily check-in

- Save `within limit` check-in.
- Confirm it stores a daily limit snapshot.
- Confirm it stores both the business date and `recordedAt`.
- Confirm estimated spend equals the snapshot.
- Confirm future daily limit recalculates.

- Save `spent less` check-in with a delta.
- Confirm estimated spend is snapshot minus delta.
- Confirm future daily limit increases or stays safer.

- Save `overspent` check-in with a delta.
- Confirm estimated spend is snapshot plus delta.
- Confirm future daily limit decreases.

- Edit a check-in.
- Confirm calculations update.

## Balance correction

- Open balance correction.
- Enter a new real balance.
- Confirm the new correction becomes the anchor.
- Confirm older check-in drift before the correction no longer affects current balance.
- Create a same-day check-in before and after a correction.
- Confirm only the check-in with `recordedAt` after the correction anchor affects the post-correction balance.
- Confirm today's limit recalculates immediately.

## Planning targets

- Add two target reserve checkpoints.
- Select one as the active planning target.
- Confirm only the selected target reserve affects today's limit.
- Confirm first-run fallback can select the nearest future target reserve when no active target is saved.
- Confirm the fallback selection is persisted and does not silently change later.
- Move the active target date into the past without resolving it.
- Confirm the reserve remains protected until resolved.

## Overdue outflows

- Create a planned outflow due before today.
- Confirm the app does not auto-complete it.
- Confirm risk level becomes danger.
- Confirm the amount remains protected.
- Resolve it as completed, skipped, rescheduled, or archived.
- Confirm the projection recalculates.

## Missed check-ins

- Simulate several days without check-ins.
- Confirm the app does not invent exact spending.
- Open Forecast and confirm balance confidence changes to stale independently of
  the risk state.
- Confirm balance correction remains available. A dedicated stale-balance
  prompt is not implemented in the current UI.

## Affordability check

- Test a small purchase.
- Confirm result shows new daily limit.
- Test a purchase that is technically affordable but leaves a very low daily limit.
- Test a purchase that leaves minimum projected surplus at or below `reserveBuffer`.
- Confirm the sheet still reports technical affordability. A distinct practical
  warning is a known current UI gap covered by engine tests, not an expected
  visible result.
- Test a purchase that causes a negative forecast.
- Confirm the first negative date appears.
- Test a reserve-only failure that does not make ending balance negative and
  confirm the purchase is rejected. Its affected date is not yet visible in the
  current sheet.
- Save simulated purchase as exact expense.
- Confirm future limit updates.

## Forecast

- Open Forecast.
- Confirm current estimated balance and balance confidence appear at the top.
- Confirm future checkpoints appear.
- Confirm projected balance appears.
- Confirm the daily limit and day count appear between significant dates.
- Confirm first risky day is highlighted.
- Confirm the projection keeps the first day, financial event days, and risk transitions while hiding unchanged days.
- Confirm recurring events inside the full forecast horizon are not hidden by a fixed row limit.
- Open global History and confirm check-ins and balance corrections appear there.
- Confirm a salary paid on the 1st and 15th is represented as two monthly checkpoints.
- Confirm a monthly checkpoint on the 31st moves to the last day in short months.
- Complete the next occurrence of a recurring outflow from Forecast.
- Confirm the current balance decreases immediately, the due-date outflow disappears from the forecast, and the payment appears in history.
- Complete a recurring inflow early and confirm the current balance increases immediately.
- Confirm the following monthly occurrence remains planned.
- Complete a future one-time inflow and confirm it increases the current balance
  immediately and disappears from its original forecast date.
- Complete a future one-time outflow and confirm it decreases the current balance
  immediately and disappears from its original forecast date.
- Confirm target reserve rows do not offer an immediate cash-completion action.
- Open History, undo the one-time completion, and confirm the event returns to
  its original date with the previous balance and limit.
- Undo the latest history action and confirm all derived values return to the previous state.
- Confirm only the newest action can be undone, then undo the newly exposed previous action.
- Confirm undo icons appear on the five reversible history rows: the newest is enabled and older rows are disabled.
- Create more than five history actions and confirm only five undo steps remain available.

## Detailed daily expense

- Enable detailed mode and confirm the daily check-in is replaced by `Add expense`.
- Open expense entry and confirm the amount field receives focus and `Other` is selected.
- Confirm the built-in list includes Lunch and Beauty but not Bars and restaurants.
- Add a personal category, select it, and save an expense with it.
- Confirm an unused personal category can be deleted after confirmation.
- Confirm a personal category used by a saved expense cannot be deleted and
  built-in categories do not expose the delete action.
- Save expenses in several categories.
- Confirm each amount is subtracted exactly from today's remaining allowance.
- Confirm the future safe limit recalculates without replacing today's remaining amount.
- Cross local midnight and confirm the new day starts with a fresh allowance.
- Add more than the daily allowance and confirm the negative remainder stays visible.
- Undo detailed expenses through History and confirm strict LIFO order and the five-action limit.
- Confirm each exact expense affects current balance.
- Confirm same-day check-in does not double-count if exact expenses are configured to win.

## Backup

- Export JSON backup.
- Confirm backup contains checkpoints, corrections, check-ins, expenses, settings.
- Import the same backup into a fresh browser profile.
- Confirm calculations match.
- Import invalid JSON.
- Confirm app shows an error and does not corrupt data.
- Export CSV and confirm the filename follows `payday-guard-export-YYYY-MM-DD.csv`.
- Open CSV in a spreadsheet and confirm non-Latin text is readable, headers use
  the selected app language, and dates remain in ISO format.
- Confirm CSV contains checkpoints, resolved occurrences, one-time cash
  movements, check-ins, balance corrections, optional expenses, affordability
  checks, categories, and settings.
- Confirm CSV does not contain the internal undo journal and cannot be selected
  in the JSON import control.
- Dismiss a guidance campaign, import JSON, and confirm current-device guidance
  progress is preserved rather than restored from the backup.
- Perform a confirmed full reset and confirm guidance progress is cleared and
  first-launch onboarding becomes eligible again.

## PWA and offline

- Build and preview the app.
- Install as PWA if browser allows.
- Reload while offline.
- Confirm Dashboard loads.
- Create a check-in offline.
- Create a balance correction offline.
- Reload again offline.
- Confirm local data persists.

## Regression focus

- Safe daily limit must update after:
  - check-in,
  - balance correction,
  - checkpoint add/edit/delete,
  - exact expense add and History undo,
  - backup import.

- UI must never require exact expenses to calculate a daily limit.
- UI must never present stale balance as highly accurate.
