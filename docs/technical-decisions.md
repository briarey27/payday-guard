# Technical Decisions

## Frontend Stack
- React
- TypeScript
- Vite
- React Router
- Zustand
- React Hook Form
- Zod

## Storage
- IndexedDB via Dexie
- Local-first persistence
- JSON export/import for backup
- First run bootstraps only default settings and system categories, not demo financial records

## App Model
- SPA
- Installable PWA
- Offline-first behavior
- No backend in MVP

## Architecture
- Business logic in pure TypeScript modules
- Storage isolated behind repositories
- UI consumes derived values from the engine
- Tests required for calculation changes
