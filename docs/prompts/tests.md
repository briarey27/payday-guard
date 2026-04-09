Write comprehensive unit tests for the calculation engine using Vitest.

Cover:
- the base salary/debt example from calculation-rules.md,
- multiple obligations between paychecks,
- overspending today lowers the daily allowance tomorrow,
- purchase is affordable,
- purchase is technically affordable but leaves too little per day,
- purchase causes negative projected balance,
- no future income,
- zero free cash,
- negative free cash,
- rounding edge cases,
- multiple events on the same day.

Please first list all test scenarios, then implement the tests.
