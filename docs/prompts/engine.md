Implement the pure TypeScript calculation engine.

Use these docs as source of truth:
- /docs/calculation-rules.md
- /docs/check-in-model.md
- /docs/balance-correction-rules.md
- /docs/affordability-rules.md

The engine must support:
- current balance estimate from latest balance correction,
- checkpoint occurrence generation,
- active planning window selection through `settings.activePlanningTargetId`,
- prefix-safe daily limit calculation,
- daily check-in estimated spending,
- same-day check-in/correction ordering through `DailyCheckIn.recordedAt` and `BalanceCorrection.dateTime`,
- missed check-in confidence state separate from risk level,
- balance correction anchoring,
- affordability simulation,
- forecast generation,
- risk state calculation.
- overdue planned outflow danger state.

Requirements:
- pure functions only,
- deterministic output,
- support only `none` and `monthly` recurrence in MVP,
- no React imports,
- no Dexie/storage imports,
- no UI copy except message seeds if necessary,
- strong TypeScript types.

Please first propose the public API, then implement.
