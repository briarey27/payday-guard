Review the codebase as a senior product engineer.

Focus on whether the implementation still follows the check-in-first direction.

Find:
- places where expense tracking became central again,
- calculation logic duplicated in UI,
- missing balance correction behavior,
- missing check-in edge cases,
- missing active planning target persistence,
- overdue planned outflows being auto-completed or ignored,
- missing affordability tests,
- risk/confidence state not split cleanly,
- accidental backend/auth assumptions,
- UX that shames the user.

Do not propose broad rewrites unless needed.
Give concrete file-level findings and fixes.
