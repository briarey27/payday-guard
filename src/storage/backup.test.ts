import { describe, expect, it } from 'vitest'

import { DEFAULT_SETTINGS, SYSTEM_CATEGORIES } from '@/domain/constants'
import {
  parseBackupJson,
  serializeBackup,
  snapshotToBackupPayload,
} from '@/storage/backup'

describe('storage backup JSON utilities', () => {
  it('serializes and parses a valid backup payload', () => {
    const payload = snapshotToBackupPayload({
      categories: SYSTEM_CATEGORIES,
      financialCheckpoints: [],
      dailyCheckIns: [],
      balanceCorrections: [],
      optionalExpenses: [],
      affordabilityChecks: [],
      settings: DEFAULT_SETTINGS,
    })

    const json = serializeBackup(payload)
    const parsed = parseBackupJson(json)

    expect(parsed.version).toBe(4)
    expect(parsed.settings[0]?.id).toBe('default')
    expect(parsed.settings[0]).not.toHaveProperty('currency')
    expect(parsed.categories).toHaveLength(SYSTEM_CATEGORIES.length)
  })

  it('rejects invalid backup JSON structures', () => {
    expect(() => parseBackupJson('{"version":4}')).toThrow('Invalid backup JSON.')
    expect(() => parseBackupJson('{')).toThrow('Invalid backup JSON.')
  })
})
