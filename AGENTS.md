# AGENTS.md

## Project intent
This project is an offline-first PWA for paycheck-based budgeting.
It is not a generic finance tracker.
The core question is: "How much can the user safely spend today?"

## Source of truth
Before changing business logic, read:
- docs/vision.md
- docs/mvp-scope.md
- docs/domain-model.md
- docs/calculation-rules.md
- docs/ux-principles.md
- docs/technical-decisions.md

## Working rules
- Do not invent product behavior.
- If behavior is unclear, list assumptions first.
- Keep business logic in pure TypeScript modules.
- Do not duplicate calculations in React components.
- Prefer small, testable functions.
- For changes to calculation logic, add or update unit tests.
- Do not add dependencies unless clearly justified.
- Keep UI mobile-first and simple.
- Use plain language in UX copy.
- Avoid turning the product into a generic budgeting dashboard.

## Commands
- Install: pnpm install
- Dev: pnpm dev
- Test: pnpm test
- Lint: pnpm lint
- Typecheck: pnpm typecheck
- Build: pnpm build

## Definition of done
A task is complete only if:
- code compiles,
- relevant tests pass,
- types are valid,
- docs are updated when behavior changes.
