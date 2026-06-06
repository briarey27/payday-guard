You are helping build a production-quality MVP.

Read the documentation in /docs first.

Important direction change:
This is no longer an expense-tracking-first app.
It is a check-in-first safe daily limit app.

Core product question:
"How much can the user safely spend today to reach the next financial checkpoint?"

MVP principles:
- Do not require logging every expense.
- Daily check-in is the main interaction.
- Balance correction is the source-of-truth calibration.
- Goal mode uses persisted `settings.activePlanningTargetId`.
- Risk level and balance confidence are separate.
- Exact expense logging is optional and secondary.
- No backend.
- No auth.
- No bank integration.
- Local-first IndexedDB storage.

Tech stack:
- React
- TypeScript strict mode
- Vite
- React Router
- Zustand
- Dexie
- React Hook Form
- Zod
- date-fns
- vite-plugin-pwa
- Vitest
- Playwright

Build in this order:
1. domain types and validation schemas,
2. pure calculation engine,
3. IndexedDB storage layer,
4. Today screen,
5. daily check-in flow,
6. balance correction flow,
7. affordability check,
8. simple forecast/history,
9. PWA setup.

Do not build statistics, charts, category analytics, payment integration, Telegram bot, or server sync yet.

Before writing code:
- summarize assumptions,
- list files to create,
- explain the order of implementation.
