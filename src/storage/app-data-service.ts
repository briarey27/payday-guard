import { createFinancialPlan } from '@/domain/engine/calculation-engine'
import type { CalculationSnapshot } from '@/domain/engine/calculation-engine'
import type { AppDataSnapshot } from '@/storage/contracts'
import { ensureBootstrapData } from '@/storage/bootstrap'
import { repositories } from '@/storage/repositories'
import { todayKey } from '@/shared/lib/date'

export interface AppDataWithPlan extends AppDataSnapshot {
  snapshot: CalculationSnapshot
}

export async function loadAppData(): Promise<AppDataSnapshot> {
  await ensureBootstrapData()

  const [categories, expenses, incomes, obligations, settings] = await Promise.all([
    repositories.categories.list(),
    repositories.expenses.list(),
    repositories.incomes.list(),
    repositories.obligations.list(),
    repositories.settings.get('default'),
  ])

  if (!settings) {
    throw new Error('Default settings are missing from the local store.')
  }

  return { categories, expenses, incomes, obligations, settings }
}

export async function loadAppDataWithPlan(referenceDate = todayKey()): Promise<AppDataWithPlan> {
  const data = await loadAppData()
  const snapshot = createFinancialPlan({
    today: referenceDate,
    expenses: data.expenses,
    incomes: data.incomes,
    obligations: data.obligations,
    settings: data.settings,
  })

  return {
    ...data,
    snapshot,
  }
}
