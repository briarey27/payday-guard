---
name: engine-regression-check
description: Use when calculation logic, safe-to-spend, forecast, or affordability behavior may have changed.
---

1. Run unit tests for the engine.
2. Check the canonical scenarios from docs/calculation-rules.md.
3. Verify edge cases:
   - zero free cash
   - negative free cash
   - multiple obligations same day
   - no future income
4. Summarize behavior changes clearly.
