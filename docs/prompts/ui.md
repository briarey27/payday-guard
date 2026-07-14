Build the core mobile-first UI for the check-in-first MVP.

Use /docs/ux-principles.md.

Screens:
1. Setup
2. Dashboard
3. Daily Check-In
4. Balance Correction
5. Can I Afford It
6. Simple Forecast/History
7. Settings / Backup

Dashboard must show:
- today's safe daily limit as the hero number,
- next checkpoint,
- days remaining,
- risk/confidence state,
- upcoming protected checkpoints,
- actions:
  - Daily check-in,
  - Can I afford it?,
  - Correct balance.

Rules:
- Do not require exact expenses.
- Do not make categories central.
- Show risk level separately from balance confidence.
- Let the user resolve overdue planned outflows.
- Let the user see or change the active planning target when goal mode is relevant.
- Do not build a finance dashboard full of charts.
- Use existing engine outputs.
- Do not duplicate calculations in UI.
- Use calm, non-judgmental copy.
