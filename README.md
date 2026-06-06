# Payday Guard

Offline-first PWA for paycheck-based budgeting.

The product is centered on one question: how much can the user safely spend today without breaking future obligations.

## MVP features
- Today screen with safe daily limit, risk state, and balance confidence
- First-run setup for current balance, next income, and first protected payment
- Daily check-ins: within limit, spent less, or overspent
- Balance corrections as calculation anchors
- Purchase check with `Can I afford it?`
- Manual financial checkpoints for income, payments, and one active planning target
- Optional exact expenses as a secondary action
- Simple forecast timeline
- Local Dexie storage without seeded financial records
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
