# Payday Guard

Payday Guard is an offline-first PWA for paycheck-based budgeting. Its main
question is: how much can the user safely spend today without breaking known
payments, reserves, and the active planning target?

The app is deliberately not a generic finance dashboard or a transaction
tracker. It works with a current-balance anchor, planned financial events, a
short daily check-in, and optional exact purchases.

## Current MVP

- First-launch welcome, language/theme choice, and financial setup.
- Dashboard with today's safe amount, risk state, check-in or detailed expense
  entry, purchase simulation, quick cash movements, and the next event.
- Forecast with current balance, significant dates, projected balances,
  occurrence completion, and balance correction.
- Events management for income, payments, reserves, savings goals, installment
  loans, and credit cards.
- One active savings goal with monthly contribution planning and progress.
- Global History and Settings sheets, including strict five-step LIFO undo.
- English and Russian interface, light and dark themes, and simple/detailed
  tracking modes.
- Local Dexie/IndexedDB storage with no seeded financial records.
- Restorable JSON backup, read-only CSV export, and offline PWA build output.
- Optional Node.js access API for email-code identity and Full entitlements;
  financial workspace data remains local.

## Implemented stack

- React 19 and TypeScript
- Vite and vite-plugin-pwa
- React Router and Zustand
- Dexie and Zod
- Node.js 24, Fastify, PostgreSQL, Nodemailer, and JOSE for the optional access
  service
- Vitest and Playwright

## Commands

```bash
pnpm install
pnpm dev
pnpm lint
pnpm typecheck
pnpm test
pnpm build
```

Access API development and build commands:

```bash
pnpm server:migrate:dev
pnpm server:dev
pnpm server:beta:dev --help
pnpm server:build
pnpm server:start
```

See [the access API guide](server/README.md) before configuring PostgreSQL,
SMTP, cookies, signing keys, or a reverse proxy.

Production artifacts and the VPS installation sequence are documented in the
[Nuqora deployment runbook](deploy/README.md).

End-to-end tests are intentionally outside the normal verification path. Run
them only when that verification is explicitly needed:

```bash
pnpm exec playwright install chromium
pnpm e2e
```

## Documentation

Start with the [documentation guide](docs/README.md). It identifies the owner
document for each product and technical topic and links to the manual QA
checklist.
