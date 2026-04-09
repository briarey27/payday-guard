# Domain Model

## Entities

### IncomeEvent
Represents expected or received money.

Fields:
- id: string
- title: string
- amount: number
- date: ISO string
- status: "planned" | "received"
- recurrence: "none" | "monthly" | "semi-monthly" | "custom"
- createdAt: ISO string
- updatedAt: ISO string

### Obligation
Represents a mandatory future payment.

Fields:
- id: string
- title: string
- amount: number
- dueDate: ISO string
- type: "loan" | "credit_card" | "friend_debt" | "rent" | "utilities" | "other"
- priority: "critical" | "high" | "normal"
- recurrence: "none" | "monthly" | "custom"
- createdAt: ISO string
- updatedAt: ISO string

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
- roundingMode: "floor" | "nearest"
- reserveBuffer: number
- forecastHorizonDays: number
- includeTodayInDivision: boolean
- lowDailyThreshold: number

## Derived Concepts
- current balance
- protected money
- free cash
- daily safe-to-spend
- projected balance
- affordability result
- risk level
