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
      guidanceProgress: [],
      historyUndoEntries: [],
      checkpointOccurrenceResolutions: [],
      dailyCheckIns: [],
      balanceCorrections: [],
      cashMovements: [],
      optionalExpenses: [],
      affordabilityChecks: [],
      settings: DEFAULT_SETTINGS,
    })

    const json = serializeBackup(payload)
    const parsed = parseBackupJson(json)

    expect(parsed.version).toBe(11)
    expect(parsed.settings[0]?.id).toBe('default')
    expect(parsed.settings[0]).not.toHaveProperty('currency')
    expect(parsed.categories).toHaveLength(SYSTEM_CATEGORIES.length)
  })

  it('preserves detailed mode and daily expense snapshots', () => {
    const payload = snapshotToBackupPayload({
      categories: SYSTEM_CATEGORIES,
      financialCheckpoints: [],
      guidanceProgress: [],
      historyUndoEntries: [],
      checkpointOccurrenceResolutions: [],
      dailyCheckIns: [],
      balanceCorrections: [],
      cashMovements: [],
      optionalExpenses: [{
        id: 'expense',
        amount: 12,
        date: '2026-07-19',
        dateTime: '2026-07-19T10:00:00.000Z',
        categoryId: 'groceries',
        necessity: 'essential',
        dailyLimitSnapshot: 40,
        createdAt: '2026-07-19T10:00:00.000Z',
        updatedAt: '2026-07-19T10:00:00.000Z',
      }],
      affordabilityChecks: [],
      settings: { ...DEFAULT_SETTINGS, calculationMode: 'detailed' },
    })

    const parsed = parseBackupJson(serializeBackup(payload))

    expect(parsed.settings[0]?.calculationMode).toBe('detailed')
    expect(parsed.optionalExpenses[0]).toMatchObject({
      date: '2026-07-19',
      dailyLimitSnapshot: 40,
    })
  })

  it('rejects invalid backup JSON structures', () => {
    expect(() => parseBackupJson('{"version":4}')).toThrow('Invalid backup JSON.')
    expect(() => parseBackupJson('{')).toThrow('Invalid backup JSON.')
  })

  it('normalizes duplicate daily check-ins while parsing a backup', () => {
    const payload = snapshotToBackupPayload({
      categories: SYSTEM_CATEGORIES,
      financialCheckpoints: [],
      guidanceProgress: [],
      historyUndoEntries: [],
      checkpointOccurrenceResolutions: [],
      dailyCheckIns: [],
      balanceCorrections: [],
      cashMovements: [],
      optionalExpenses: [],
      affordabilityChecks: [],
      settings: DEFAULT_SETTINGS,
    })
    payload.dailyCheckIns = [
      {
        id: 'old',
        date: '2026-06-07',
        recordedAt: '2026-06-07T20:00:00.000Z',
        status: 'within_limit',
        dailyLimitSnapshot: 20,
        estimatedSpendAmount: 20,
        createdAt: '2026-06-07T20:00:00.000Z',
        updatedAt: '2026-06-07T20:00:00.000Z',
      },
      {
        id: 'latest',
        date: '2026-06-07',
        recordedAt: '2026-06-07T21:00:00.000Z',
        status: 'over_limit',
        dailyLimitSnapshot: 15,
        deltaAmount: 5,
        estimatedSpendAmount: 20,
        createdAt: '2026-06-07T21:00:00.000Z',
        updatedAt: '2026-06-07T21:00:00.000Z',
      },
    ]

    const parsed = parseBackupJson(serializeBackup(payload))

    expect(parsed.dailyCheckIns).toEqual([
      expect.objectContaining({
        id: 'daily-check-in:2026-06-07',
        status: 'over_limit',
        dailyLimitSnapshot: 20,
        estimatedSpendAmount: 25,
      }),
    ])
  })

  it('reactivates completed recurring templates from legacy backups', () => {
    const payload = snapshotToBackupPayload({
      categories: SYSTEM_CATEGORIES,
      financialCheckpoints: [{
        id: 'rent',
        title: 'Rent',
        kind: 'rent',
        effect: 'outflow',
        amount: 95_000,
        dayOfMonth: 15,
        recurrence: 'monthly',
        status: 'completed',
        createdAt: '2026-06-01T00:00:00.000Z',
        updatedAt: '2026-06-15T00:00:00.000Z',
      }],
      guidanceProgress: [],
      historyUndoEntries: [],
      checkpointOccurrenceResolutions: [],
      dailyCheckIns: [],
      balanceCorrections: [],
      cashMovements: [],
      optionalExpenses: [],
      affordabilityChecks: [],
      settings: DEFAULT_SETTINGS,
    })

    const parsed = parseBackupJson(serializeBackup(payload))

    expect(parsed.financialCheckpoints[0]?.status).toBe('planned')
  })

  it('preserves undo entries for resolved one-time checkpoints', () => {
    const payload = snapshotToBackupPayload({
      categories: SYSTEM_CATEGORIES,
      financialCheckpoints: [],
      guidanceProgress: [],
      historyUndoEntries: [{
        id: 'undo-checkpoint',
        action: 'checkpoint_resolved',
        entity: 'financialCheckpoints',
        entityId: 'bonus-once',
        previousValueJson: '{}',
        sequence: 1,
        createdAt: '2026-07-14T09:00:00.000Z',
      }],
      checkpointOccurrenceResolutions: [],
      dailyCheckIns: [],
      balanceCorrections: [],
      cashMovements: [],
      optionalExpenses: [],
      affordabilityChecks: [],
      settings: DEFAULT_SETTINGS,
    })

    const parsed = parseBackupJson(serializeBackup(payload))

    expect(parsed.historyUndoEntries[0]).toMatchObject({
      action: 'checkpoint_resolved',
      entity: 'financialCheckpoints',
      entityId: 'bonus-once',
    })
  })

  it('preserves credit obligation details in version 11 backups', () => {
    const payload = snapshotToBackupPayload({
      categories: SYSTEM_CATEGORIES,
      financialCheckpoints: [{
        id: 'loan',
        title: 'Car loan',
        kind: 'debt_payment',
        effect: 'outflow',
        amount: 10_000,
        dayOfMonth: 5,
        recurrence: 'monthly',
        status: 'planned',
        debt: {
          productType: 'installment_loan',
          payoffAmount: 100_000,
          plannedEndDate: '2027-06-30',
        },
        createdAt: '2026-07-01T00:00:00.000Z',
        updatedAt: '2026-07-01T00:00:00.000Z',
      }],
      guidanceProgress: [],
      historyUndoEntries: [],
      checkpointOccurrenceResolutions: [],
      dailyCheckIns: [],
      balanceCorrections: [],
      cashMovements: [],
      optionalExpenses: [],
      affordabilityChecks: [],
      settings: DEFAULT_SETTINGS,
    })

    const parsed = parseBackupJson(serializeBackup(payload))

    expect(parsed.version).toBe(11)
    expect(parsed.financialCheckpoints[0]?.debt).toEqual({
      productType: 'installment_loan',
      payoffAmount: 100_000,
      plannedEndDate: '2027-06-30',
    })
  })

  it('imports version 6 backups without cash movements', () => {
    const legacySettings: Record<string, unknown> = { ...DEFAULT_SETTINGS }
    delete legacySettings.calculationMode
    delete legacySettings.displayName
    const legacyJson = JSON.stringify({
      version: 6,
      exportedAt: '2026-07-14T10:00:00.000Z',
      financialCheckpoints: [],
      historyUndoEntries: [],
      checkpointOccurrenceResolutions: [],
      dailyCheckIns: [],
      balanceCorrections: [],
      optionalExpenses: [],
      affordabilityChecks: [],
      categories: SYSTEM_CATEGORIES,
      settings: [legacySettings],
    })

    const parsed = parseBackupJson(legacyJson)

    expect(parsed.version).toBe(11)
    expect(parsed.cashMovements).toEqual([])
    expect(parsed.settings[0]).toMatchObject({
      calculationMode: 'simple',
      theme: 'light',
    })
    expect(parsed.settings[0]?.displayName).toBeUndefined()
  })

  it('preserves links between borrowed money and its repayment', () => {
    const payload = snapshotToBackupPayload({
      categories: SYSTEM_CATEGORIES,
      financialCheckpoints: [{
        id: 'repayment',
        title: 'Borrowing repayment',
        kind: 'mandatory_payment',
        effect: 'outflow',
        amount: 10_000,
        date: '2026-07-20',
        recurrence: 'none',
        status: 'planned',
        linkedCashMovementId: 'receipt',
        createdAt: '2026-07-10T10:00:00.000Z',
        updatedAt: '2026-07-10T10:00:00.000Z',
      }],
      guidanceProgress: [],
      historyUndoEntries: [],
      checkpointOccurrenceResolutions: [],
      dailyCheckIns: [],
      balanceCorrections: [],
      cashMovements: [{
        id: 'receipt',
        direction: 'inflow',
        amount: 10_000,
        dateTime: '2026-07-10T10:00:00.000Z',
        borrowingRepaymentCheckpointId: 'repayment',
        createdAt: '2026-07-10T10:00:00.000Z',
      }, {
        id: 'protected-expense',
        direction: 'outflow',
        amount: 500_000,
        dateTime: '2026-07-11T10:00:00.000Z',
        fundingSource: 'financial_protection',
        createdAt: '2026-07-11T10:00:00.000Z',
      }],
      optionalExpenses: [],
      affordabilityChecks: [],
      settings: DEFAULT_SETTINGS,
    })

    const parsed = parseBackupJson(serializeBackup(payload))

    expect(parsed.financialCheckpoints[0]?.linkedCashMovementId).toBe('receipt')
    expect(parsed.cashMovements[0]?.borrowingRepaymentCheckpointId).toBe('repayment')
    expect(parsed.cashMovements[1]?.fundingSource).toBe('financial_protection')
  })
})
