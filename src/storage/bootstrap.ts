import { DEFAULT_SETTINGS } from '@/domain/constants'
import { detectPreferredLocale } from '@/shared/i18n/locales'
import { appDatabase } from '@/storage/app-database'
import { getSystemCategories } from '@/storage/seed'
import { repositories } from '@/storage/repositories'

const RESET_STORAGE_KEY = 'payday-guard-checkin-first-storage-v1'

function getResetStorage() {
  try {
    return globalThis.localStorage
  } catch {
    return null
  }
}

export function clearBootstrapResetMarker() {
  const storage = getResetStorage()

  if (!storage) {
    return
  }

  storage.removeItem(RESET_STORAGE_KEY)
}

async function resetLegacyDataOnce() {
  const storage = getResetStorage()

  if (!storage || storage.getItem(RESET_STORAGE_KEY) === 'done') {
    return
  }

  const [settings, checkpointCount, correctionCount] = await Promise.all([
    repositories.settings.get('default'),
    repositories.financialCheckpoints.count(),
    repositories.balanceCorrections.count(),
  ])

  const hasNewModelData = settings !== undefined && (checkpointCount > 0 || correctionCount > 0)

  if (!hasNewModelData) {
    appDatabase.close()
    await appDatabase.delete()
    await appDatabase.open()
  }

  storage.setItem(RESET_STORAGE_KEY, 'done')
}

export async function ensureBootstrapData() {
  await resetLegacyDataOnce()

  const [settings, categoryCount] = await Promise.all([
    repositories.settings.get('default'),
    repositories.categories.count(),
  ])

  await appDatabase.transaction(
    'rw',
    [
      appDatabase.categories,
      appDatabase.financialCheckpoints,
      appDatabase.historyUndoEntries,
      appDatabase.checkpointOccurrenceResolutions,
      appDatabase.dailyCheckIns,
      appDatabase.balanceCorrections,
      appDatabase.optionalExpenses,
      appDatabase.affordabilityChecks,
      appDatabase.settings,
    ],
    async () => {
      const timestamp = new Date().toISOString()

      if (!settings) {
        await repositories.settings.put({
          ...DEFAULT_SETTINGS,
          locale: detectPreferredLocale(),
          createdAt: timestamp,
          updatedAt: timestamp,
        })
      }

      if (categoryCount === 0) {
        await repositories.categories.bulkPut(getSystemCategories())
      }
    },
  )
}
