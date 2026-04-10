import { DEFAULT_SETTINGS } from '@/domain/constants'
import { appDatabase } from '@/storage/app-database'
import { repositories } from '@/storage/repositories'
import { buildDemoScenario, getSystemCategories } from '@/storage/seed'

export async function ensureBootstrapData() {
  const [settings, categoryCount, incomeCount, obligationCount, expenseCount] = await Promise.all([
    repositories.settings.get('default'),
    repositories.categories.count(),
    repositories.incomes.count(),
    repositories.obligations.count(),
    repositories.expenses.count(),
  ])

  await appDatabase.transaction(
    'rw',
    [
      appDatabase.categories,
      appDatabase.expenses,
      appDatabase.incomes,
      appDatabase.obligations,
      appDatabase.settings,
    ],
    async () => {
      if (!settings) {
        await repositories.settings.put(DEFAULT_SETTINGS)
      }

      if (categoryCount === 0) {
        await repositories.categories.bulkPut(getSystemCategories())
      }

      if (incomeCount === 0 && obligationCount === 0 && expenseCount === 0) {
        const demoScenario = buildDemoScenario()
        await repositories.incomes.bulkPut(demoScenario.incomes)
        await repositories.obligations.bulkPut(demoScenario.obligations)
        await repositories.expenses.bulkPut(demoScenario.expenses)
      }
    },
  )
}
