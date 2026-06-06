Implement the domain model for the check-in-first MVP.

Use /docs/domain-model.md as the source of truth.

Create:
- TypeScript domain types,
- Zod validation schemas,
- default settings,
- helper types for derived results,
- storage row mapping if needed.

Required entities:
- FinancialCheckpoint
- BalanceCorrection
- DailyCheckIn
- OptionalExpense
- Settings
- AffordabilityCheck optional

Rules:
- No `any`.
- No React imports.
- No storage access in domain types.
- `DailyCheckIn` must include `recordedAt`.
- `Settings` must include optional `activePlanningTargetId`.
- MVP recurrence is only `none` and `monthly`.
- Keep exact expenses optional and secondary.
- Do not reintroduce expense-tracking-first architecture.
