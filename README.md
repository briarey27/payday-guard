# Payday Guard Starter

Starter repository files for configuring Codex around an offline-first PWA for paycheck-based budgeting.

## Included
- `AGENTS.md` with project rules
- `.codex/config.toml` with conservative agent settings
- three custom agents in `.codex/agents/`
- one starter skill in `.agents/skills/`
- core product docs in `docs/`
- prompt templates in `docs/prompts/`

## Suggested next steps
1. Copy these files into a fresh repository.
2. Scaffold the app with Vite + React + TypeScript.
3. Open the repo in Codex.
4. Start with `docs/prompts/bootstrap.md`.
5. Move next to `docs/prompts/engine.md` and `docs/prompts/tests.md`.

## Local AI setup
- Do not run `ollama serve` in the same interactive Codex terminal session. It is a long-lived server process, so the session stays in `waiting` until that process exits.
- Start Ollama as a background service instead: `pnpm ai:ollama:start`
- On macOS, the helper prefers `brew services start ollama`. If that is unavailable, it falls back to a detached `nohup ollama serve` process with logs in `/tmp` or `$TMPDIR`.
- After Ollama is running in the background, use `grepai` commands from the normal terminal session without blocking Codex.
