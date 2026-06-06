Implement the local IndexedDB storage layer with Dexie.

Use /docs/domain-model.md and /docs/technical-decisions.md.

Tables:
- financialCheckpoints
- dailyCheckIns
- balanceCorrections
- optionalExpenses
- affordabilityChecks optional
- settings

Requirements:
- repositories for each table,
- no UI should access Dexie directly,
- export/import JSON backup,
- schema versioning,
- persist `settings.activePlanningTargetId`,
- persist `DailyCheckIn.recordedAt`,
- safe invalid import handling,
- no demo financial records seeded by default unless user chooses demo mode,
- system defaults only on first run.

Keep storage independent from React components.
