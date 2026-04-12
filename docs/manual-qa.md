# Manual QA Checklist

Use this checklist before calling the MVP done.

## Setup
- Run `pnpm build`.
- Run `pnpm preview --host 127.0.0.1 --port 4173`.
- Open the app in a fresh browser profile so local IndexedDB starts empty.

## Bootstrap
- Open `/`.
- Confirm the app starts without seeded financial records.
- Confirm the first-run state only contains default settings and system categories.
- Confirm `Today`, `Forecast`, `Stats`, and `Settings` tabs all open successfully.
- Confirm the initial language matches the browser locale when using `en`, `ru`, or `es`.

## Today flow
- Confirm the `Safe to spend today` value is visible.
- Set `How much I have now` in app settings and confirm the `Today` value updates immediately after save.
- Add a new expense after that correction and confirm the current amount and daily allowance move from the corrected baseline.
- Open `Can I afford it?`, run a small purchase check, and confirm the purchase result card appears.
- Open `Add expense`, save an expense, and confirm the new expense is reflected in the UI.

## Settings CRUD
- In `Update local planning rules`, switch the language to Russian and confirm navigation, headings, and action labels change to Russian after save.
- Switch the language to Spanish and confirm the same UI areas change to Spanish after save.
- Reload the page and confirm the selected language persists.
- Create a custom category and confirm it appears in `System and custom categories`.
- Create an income and confirm it appears in `Latest income entries`.
- Create an obligation and confirm it appears in `Upcoming mandatory payments`.
- Edit one income, one obligation, and one expense, then confirm the updated values persist after reload.
- Delete one custom category that is not in use and confirm it is removed.

## Backup
- Export backup JSON and confirm the payload is non-empty.
- Import the exported JSON back into the app and confirm the app reloads cleanly.
- Import a modified payload with a clearly visible test record and confirm the imported record appears.

## Forecast and stats
- Open `Forecast` and confirm the overview card and timeline render.
- Toggle between `Show 35 days` and `Show 14 days`.
- Open `Stats` and confirm total spending, split, recent expenses, and category cards render.

## Offline and PWA
- Install the app if the browser offers installation.
- With the app open, switch DevTools network to offline.
- Reload the page and confirm the last local state still loads.
- Add or edit a local record while offline and confirm it persists after another reload.
- Reconnect network and confirm the app keeps the same local data.

## Regression focus
- Confirm safe-to-spend reacts after creating, editing, importing, or deleting financial records.
- Confirm system categories stay locked.
- Confirm importing invalid JSON shows an error instead of corrupting local data.
