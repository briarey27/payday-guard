# Domain Model

## Entities

### IncomeEvent
Represents either a monthly planned income template or a one-time received income.

Fields:
- id: string
- title: string
- amount: number
- date?: ISO string
- dayOfMonth?: number
- status: "planned" | "received"
- recurrence: "none" | "monthly" | "semi-monthly" | "custom"
- createdAt: ISO string
- updatedAt: ISO string

Rules:
- `status = "planned"` with `dayOfMonth` means a monthly income template.
- `status = "received"` with `date` means real money already received and available in balance.

### Obligation
Represents a mandatory payment template or a one-time mandatory payment.

Fields:
- id: string
- title: string
- amount: number
- dueDate?: ISO string
- dayOfMonth?: number
- type: "loan" | "credit_card" | "friend_debt" | "rent" | "utilities" | "other"
- priority: "critical" | "high" | "normal"
- recurrence: "none" | "monthly" | "custom"
- interestRate?: number
- remainingBalance?: number
- createdAt: ISO string
- updatedAt: ISO string

Rules:
- `dayOfMonth` means the obligation repeats monthly on that calendar day.
- If a month is shorter than `dayOfMonth`, the occurrence moves to the last day of that month.
- `interestRate` and `remainingBalance` are optional debt-planning metadata for loans and credit cards.

### Expense
Represents an actual user spending event.

Fields:
- id: string
- amount: number
- date: ISO string
- categoryId: string
- note?: string
- necessity: "essential" | "optional" | "harmful"
- createdAt: ISO string
- updatedAt: ISO string

### Category
Fields:
- id: string
- name: string
- kind: "essential" | "optional" | "harmful" | "other"
- isSystem: boolean

### Settings
Fields:
- id: "default"
- currency: string
- balanceAnchorAmount?: number
- balanceAnchorUpdatedAt?: ISO string
- roundingMode: "floor" | "nearest"
- reserveBuffer: number
- forecastHorizonDays: number
- includeTodayInDivision: boolean
- lowDailyThreshold: number

Notes:
- Currency can remain in storage for compatibility, but the simplified UX may render plain numbers without a currency sign.
- Daily safe-to-spend is now stored and displayed with up to 2 decimal places.
- `balanceAnchorAmount` and `balanceAnchorUpdatedAt` let the user say "this is how much I have right now", after which the engine applies only newer movements on top of that anchor.

## Derived Concepts
- current balance
- protected money
- free cash
- daily safe-to-spend
- projected balance
- affordability result
- risk level
