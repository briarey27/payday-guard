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
- Before finishing each stage, check `git status` for untracked files.
- If a created or changed file belongs in the repository, add it to git instead of leaving it untracked.
- If a file should stay local-only, say that explicitly in the report.
- Do not run e2e tests as part of the normal end-of-task verification.
- Run e2e tests only when the user explicitly asks for them.

## Semantic search workflow
- Before reading a large number of files, use grepai first.
- Use `grepai search` to find logic by intent before opening files.
- Use `grepai trace callers` and `grepai trace callees` to analyze change impact before editing.
- Do not read the repository blindly without a prior semantic search when grepai is available.
- If grepai or Ollama is unavailable, say that explicitly in the report.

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

Default verification should use simple checks such as lint, typecheck, unit tests, and build when relevant.
E2E tests are outside the default verification path and require an explicit user command.
