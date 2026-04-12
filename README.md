# Payday Guard

Offline-first PWA for paycheck-based budgeting.

The product is centered on one question: how much can the user safely spend today without breaking future obligations.

## MVP features
- Today screen with safe-to-spend and risk state
- Purchase check with `Can I afford it?`
- Manual incomes, obligations, expenses, and expense categories
- Forecast timeline
- Basic category stats
- UI localization for English, Russian, and Spanish
- Local Dexie storage with seeded demo scenario
- JSON export/import backup
- PWA manifest and service worker build output

## Stack
- React
- TypeScript
- Zustand
- Dexie
- Vite
- Playwright
- Vitest

## Commands
- `pnpm install`
- `pnpm dev`
- `pnpm build`
- `pnpm lint`
- `pnpm typecheck`
- `pnpm test`
- `pnpm e2e`

## E2E note
Playwright smoke specs live in `tests/e2e`.

Before the first `pnpm e2e` run, install the browser binary:

```bash
pnpm exec playwright install chromium
```

## Localization
- The app supports `en`, `ru`, and `es`.
- On first bootstrap the locale is inferred from `navigator.language`.
- The active language can be changed later in `Settings -> Update local planning rules`.

## Product docs
- [vision](docs/vision.md)
- [mvp scope](docs/mvp-scope.md)
- [domain model](docs/domain-model.md)
- [calculation rules](docs/calculation-rules.md)
- [ux principles](docs/ux-principles.md)
- [technical decisions](docs/technical-decisions.md)
- [manual QA checklist](docs/manual-qa.md)

## Local AI setup
- Do not run `ollama serve` in the same interactive Codex terminal session.
- Start Ollama in the background with `pnpm ai:ollama:start`.
- After Ollama is up, use `grepai` from the normal terminal session.
