export const incomeStatusOptions = [
  { value: 'planned', label: 'Planned' },
  { value: 'received', label: 'Received' },
] as const

export const incomeRecurrenceOptions = [
  { value: 'none', label: 'One time' },
  { value: 'monthly', label: 'Monthly' },
  { value: 'semi-monthly', label: 'Semi-monthly' },
  { value: 'custom', label: 'Custom' },
] as const

export const obligationTypeOptions = [
  { value: 'rent', label: 'Rent' },
  { value: 'credit_card', label: 'Credit card' },
  { value: 'loan', label: 'Loan' },
  { value: 'friend_debt', label: 'Personal debt' },
  { value: 'utilities', label: 'Utilities' },
  { value: 'other', label: 'Other' },
] as const

export const obligationPriorityOptions = [
  { value: 'critical', label: 'Critical' },
  { value: 'high', label: 'High' },
  { value: 'normal', label: 'Normal' },
] as const

export const obligationRecurrenceOptions = [
  { value: 'none', label: 'One time' },
  { value: 'monthly', label: 'Monthly' },
  { value: 'custom', label: 'Custom' },
] as const

export const roundingModeOptions = [
  { value: 'floor', label: 'Round down' },
  { value: 'nearest', label: 'Round to nearest' },
] as const

export const categoryKindOptions = [
  { value: 'essential', label: 'Essential' },
  { value: 'optional', label: 'Optional' },
  { value: 'harmful', label: 'Harmful' },
  { value: 'other', label: 'Other' },
] as const
