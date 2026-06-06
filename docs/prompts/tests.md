Write comprehensive Vitest tests for the calculation engine.

Cover:
- setup incomplete when no balance correction exists,
- basic payday survival scenario,
- mandatory payments before next income,
- saving goal as target reserve,
- one active target reserve selected through settings,
- inactive target reserves ignored until selected,
- active target reserve remains protected after its date until resolved,
- within-limit check-in,
- under-limit check-in,
- over-limit check-in,
- same-day balance correction and check-in ordering by timestamp,
- balance correction resets estimated drift,
- missed check-ins lower confidence,
- risk level remains separate from balance confidence,
- no future income fallback,
- multiple checkpoints on same day,
- recurring monthly checkpoint on short month,
- overdue planned outflow creates danger and remains protected,
- purchase technically affordable,
- purchase practically dangerous,
- purchase practically dangerous because minimum projected surplus is at or below reserve buffer,
- purchase not affordable,
- negative balance,
- zero daily limit,
- rounding behavior.

Before implementation:
1. list test scenarios,
2. identify expected outputs,
3. then write tests.
