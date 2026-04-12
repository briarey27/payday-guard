import { appDatabase } from '@/storage/app-database'
import { repositories } from '@/storage/repositories'
import { DEFAULT_SETTINGS } from '@/domain/constants'
import { getSystemCategories } from '@/storage/seed'
import { detectPreferredLocale } from '@/shared/i18n/locales'

const RESET_STORAGE_KEY = 'payday-guard-empty-start-v1'

function getResetStorage() {
  try {
    return globalThis.localStorage
  } catch {
    return null
  }
}

async function resetPersistedDataOnce() {
  const storage = getResetStorage()

  if (!storage || storage.getItem(RESET_STORAGE_KEY) === 'done') {
    return
  }

  const [settings, categoryCount, incomeCount, obligationCount, expenseCount] = await Promise.all([
    repositories.settings.get('default'),
    repositories.categories.count(),
    repositories.incomes.count(),
    repositories.obligations.count(),
    repositories.expenses.count(),
  ])

  const hasStoredData =
    settings !== undefined ||
    categoryCount > 0 ||
    incomeCount > 0 ||
    obligationCount > 0 ||
    expenseCount > 0

  if (hasStoredData) {
    appDatabase.close()
    await appDatabase.delete()
    await appDatabase.open()
  }

  storage.setItem(RESET_STORAGE_KEY, 'done')
}

export async function ensureBootstrapData() {
  await resetPersistedDataOnce()

  const [settings, categoryCount] = await Promise.all([
    repositories.settings.get('default'),
    repositories.categories.count(),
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
        await repositories.settings.put({
          ...DEFAULT_SETTINGS,
          locale: detectPreferredLocale(),
        })
      }

      if (categoryCount === 0) {
        await repositories.categories.bulkPut(getSystemCategories())
      }
    },
  )
}
