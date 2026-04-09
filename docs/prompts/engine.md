Implement a pure TypeScript calculation engine for the app.

Use /docs/calculation-rules.md as the exact source of truth.

The engine must:
- compute current balance,
- find next income boundary,
- calculate protected obligations,
- calculate free cash before next income,
- calculate daily safe-to-spend,
- simulate a hypothetical purchase,
- produce daily forecast for a configurable horizon,
- return risk levels.

Requirements:
- pure functions only
- deterministic behavior
- no React imports
- no storage access
- clean API design
- edge-case handling

Please first:
1. propose the public API of the engine,
2. list unclear points and assumptions,
3. then implement the module.
