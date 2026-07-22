# Manual QA Checklist

Use this checklist before calling the check-in-first MVP done.

## Setup

- Open the app in a fresh browser profile.
- Confirm IndexedDB starts empty.
- Confirm the app asks for current balance.
- Enter current balance.
- Add next income.
- Add at least one mandatory payment.
- Confirm the Dashboard becomes available.

## Dashboard

- Confirm today's safe daily limit is the most prominent number.
- Confirm current balance and protected context are visible below the limit.
- Confirm affordability and daily check-in remain the primary actions.
- Confirm risk state is visible but not aggressive.
- Confirm balance confidence appears separately from risk when stale or unknown.
- Save a one-time income and confirm current balance, daily limit, and Forecast update.
- Save a one-time expense and confirm the same values recalculate downward.
- Confirm neither quick action requires a category.
- Open History and undo the latest movement; confirm the previous calculation returns.

## Mobile workspace

- Confirm the primary screen order is Dashboard, Forecast, Events.
- Drag left and right and confirm the panel follows the finger before settling.
- Start swipes on a button and inside each vertical scroll area; confirm horizontal
  movement changes panels while taps and vertical movement keep their normal behavior.
- Confirm the header and floating menu do not move with the panel track.
- Confirm mostly vertical gestures do not change screens.
- Confirm swiping does not change the URL or browser history.
- Confirm the header shows the active screen name and `1 / 3`, `2 / 3`, or `3 / 3`.
- Confirm arrow keys switch screens when the main workspace has focus.
- Confirm the floating menu has only Settings and History.
- Confirm the menu respects the phone safe area and does not block the final form action while scrolled to the bottom.
- Open and close both panels and confirm they animate in and out from the bottom.

## Preferences

- Save an optional display name and confirm it appears in the stationary header.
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
- Confirm balance confidence warning appears.
- Confirm the app suggests balance correction.

## Affordability check

- Test a small purchase.
- Confirm result shows new daily limit.
- Test a purchase that is technically affordable but leaves a very low daily limit.
- Confirm practical warning appears.
- Test a purchase that leaves minimum projected surplus at or below `reserveBuffer`.
- Confirm practical warning appears even if the purchase is technically affordable.
- Test a purchase that causes a negative forecast.
- Confirm first risky date appears.
- Save simulated purchase as exact expense.
- Confirm future limit updates.

## Forecast

- Open Forecast.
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
  - exact expense add/edit/delete,
  - backup import.

- UI must never require exact expenses to calculate a daily limit.
- UI must never present stale balance as highly accurate.
