import type { Dispatch, FormEvent, SetStateAction } from 'react'

import type { Category, IncomeEvent, Obligation, Settings } from '@/domain/types'
import { compareDateKeys } from '@/shared/lib/date'

export type RunManagedAction = (actionKey: string, work: () => Promise<void>, successMessage: string) => Promise<void>

export type NoticeSetter = Dispatch<SetStateAction<string | null>>
export type EditingIdSetter = Dispatch<SetStateAction<string | null>>
export type ImportJsonSetter = Dispatch<SetStateAction<string>>
export type SettingsFormHandler = (event: FormEvent<HTMLFormElement>) => Promise<void>
export type SettingsEntityFormHandler = (event: FormEvent<HTMLFormElement>, id: string) => Promise<void>
export type SettingsDeleteHandler = (id: string) => Promise<void>

export interface ManagedSettingsHookParams {
  runManagedAction: RunManagedAction
  setNotice: NoticeSetter
}

export interface CategoryDraft {
  kind: Category['kind']
  name: string
}

export interface IncomeDraft {
  amount: number
  date: string
  recurrence: IncomeEvent['recurrence']
  status: IncomeEvent['status']
  title: string
}

export interface ObligationDraft {
  amount: number
  dueDate: string
  priority: Obligation['priority']
  recurrence: Obligation['recurrence']
  title: string
  type: Obligation['type']
}

export interface ExpenseDraft {
  amount: number
  categoryId: string
  date: string
  note: string
}

export interface RulesDraft {
  currency: string
  forecastHorizonDays: number
  includeTodayInDivision: boolean
  locale: Settings['locale']
  lowDailyThreshold: number
  reserveBuffer: number
  roundingMode: Settings['roundingMode']
}

export function readText(formData: FormData, key: string) {
  return String(formData.get(key) ?? '').trim()
}

export function readNumber(formData: FormData, key: string) {
  return Number(formData.get(key))
}

export function readCategoryDraft(formData: FormData): CategoryDraft {
  return {
    kind: readText(formData, 'kind') as Category['kind'],
    name: readText(formData, 'name'),
  }
}

export function readIncomeDraft(formData: FormData): IncomeDraft {
  return {
    amount: readNumber(formData, 'amount'),
    date: readText(formData, 'date'),
    recurrence: readText(formData, 'recurrence') as IncomeEvent['recurrence'],
    status: readText(formData, 'status') as IncomeEvent['status'],
    title: readText(formData, 'title'),
  }
}

export function readObligationDraft(formData: FormData): ObligationDraft {
  return {
    amount: readNumber(formData, 'amount'),
    dueDate: readText(formData, 'dueDate'),
    priority: readText(formData, 'priority') as Obligation['priority'],
    recurrence: readText(formData, 'recurrence') as Obligation['recurrence'],
    title: readText(formData, 'title'),
    type: readText(formData, 'type') as Obligation['type'],
  }
}

export function readExpenseDraft(formData: FormData): ExpenseDraft {
  return {
    amount: readNumber(formData, 'amount'),
    categoryId: readText(formData, 'categoryId'),
    date: readText(formData, 'date'),
    note: readText(formData, 'note'),
  }
}

export function readRulesDraft(formData: FormData): RulesDraft {
  return {
    currency: readText(formData, 'currency'),
    forecastHorizonDays: readNumber(formData, 'forecastHorizonDays'),
    includeTodayInDivision: formData.get('includeTodayInDivision') === 'on',
    locale: readText(formData, 'locale') as Settings['locale'],
    lowDailyThreshold: readNumber(formData, 'lowDailyThreshold'),
    reserveBuffer: readNumber(formData, 'reserveBuffer'),
    roundingMode: readText(formData, 'roundingMode') as Settings['roundingMode'],
  }
}

export function hasPositiveAmount(amount: number) {
  return Number.isFinite(amount) && amount > 0
}

export function sortLatestByDate<T extends { date?: string }>(items: T[], limit = 8) {
  return [...items]
    .filter((item): item is T & { date: string } => typeof item.date === 'string' && item.date.length > 0)
    .sort((left, right) => compareDateKeys(right.date, left.date))
    .slice(0, limit)
}

export function sortUpcomingByDueDate<T extends { dueDate?: string }>(items: T[], limit = 8) {
  return [...items]
    .filter(
      (item): item is T & { dueDate: string } =>
        typeof item.dueDate === 'string' && item.dueDate.length > 0,
    )
    .sort((left, right) => compareDateKeys(left.dueDate, right.dueDate))
    .slice(0, limit)
}

export async function runDeleteWithEditReset({
  actionKey,
  deleteItem,
  editingId,
  id,
  runManagedAction,
  setEditingId,
  successMessage,
}: {
  actionKey: string
  deleteItem: (id: string) => Promise<void>
  editingId: string | null
  id: string
  runManagedAction: RunManagedAction
  setEditingId: EditingIdSetter
  successMessage: string
}) {
  await runManagedAction(
    actionKey,
    async () => {
      await deleteItem(id)
      if (editingId === id) {
        setEditingId(null)
      }
    },
    successMessage,
  )
}
