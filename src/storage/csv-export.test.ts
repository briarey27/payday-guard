import { describe, expect, it } from 'vitest'

import { DEFAULT_SETTINGS } from '@/domain/constants'
import type { AppDataSnapshot } from '@/storage/contracts'
import { serializeAppDataCsv } from '@/storage/csv-export'

const timestamp = '2026-07-14T09:00:00.000Z'

function createSnapshot(): AppDataSnapshot {
  return {
    financialCheckpoints: [{
      id: 'checkpoint-1',
      title: '=SUM(1,2)',
      kind: 'debt_payment',
      effect: 'outflow',
      amount: 500,
      dayOfMonth: 20,
      recurrence: 'monthly',
      status: 'planned',
      debt: {
        productType: 'installment_loan',
        payoffAmount: 5000,
        plannedEndDate: '2027-06-30',
      },
      createdAt: timestamp,
      updatedAt: timestamp,
    }],
    guidanceProgress: [],
    historyUndoEntries: [{
      id: 'internal-undo-must-not-export',
      action: 'cash_movement_saved',
      entity: 'cashMovements',
      entityId: 'movement-1',
      sequence: 1,
      createdAt: timestamp,
    }],
    checkpointOccurrenceResolutions: [{
      id: 'checkpoint-1:2026-07-20',
      checkpointId: 'checkpoint-1',
      occurrenceDate: '2026-07-20',
      status: 'completed',
      resolvedAt: timestamp,
    }],
    dailyCheckIns: [{
      id: 'daily-check-in:2026-07-14',
      date: '2026-07-14',
      recordedAt: timestamp,
      status: 'under_limit',
      dailyLimitSnapshot: 100,
      deltaAmount: 25,
      estimatedSpendAmount: 75,
      note: 'Обычный день',
      createdAt: timestamp,
      updatedAt: timestamp,
    }],
    balanceCorrections: [{
      id: 'correction-1',
      amount: 1500,
      dateTime: timestamp,
      reason: 'manual_correction',
      note: 'Фактический баланс',
      createdAt: timestamp,
    }],
    cashMovements: [{
      id: 'movement-1',
      direction: 'inflow',
      amount: 200,
      dateTime: timestamp,
      note: '+не формула',
      createdAt: timestamp,
    }, {
      id: 'movement-protection',
      direction: 'outflow',
      amount: 500_000,
      dateTime: timestamp,
      fundingSource: 'financial_protection',
      createdAt: timestamp,
    }],
    optionalExpenses: [{
      id: 'expense-1',
      amount: 35,
      dateTime: timestamp,
      categoryId: 'category-1',
      necessity: 'optional',
      note: 'Кофе',
      createdAt: timestamp,
      updatedAt: timestamp,
    }],
    affordabilityChecks: [{
      id: 'affordability-1',
      amount: 300,
      dateTime: timestamp,
      isTechnicallyAffordable: true,
      isPracticallyDangerous: false,
      dailyLimitBeforePurchase: 100,
      dailyLimitAfterPurchase: 80,
      minProjectedSurplusAfterPurchase: 400,
      message: 'Покупка допустима',
      createdAt: timestamp,
    }],
    categories: [{
      id: 'category-1',
      name: 'Кафе',
      kind: 'optional',
      isSystem: false,
    }],
    settings: {
      ...DEFAULT_SETTINGS,
      displayName: '@пользователь',
      locale: 'ru',
      createdAt: timestamp,
      updatedAt: timestamp,
    },
  }
}

describe('CSV data export', () => {
  it('exports every user-facing data type with localized headers and ISO dates', () => {
    const csv = serializeAppDataCsv(createSnapshot(), 'ru')

    expect(csv.startsWith('\uFEFF"Тип записи","ID","Связанный ID","Дата","Дата и время"')).toBe(true)
    expect(csv.endsWith('\r\n')).toBe(true)
    expect(csv).toContain('"financial_checkpoint"')
    expect(csv).toContain('"checkpoint_occurrence"')
    expect(csv).toContain('"cash_movement"')
    expect(csv).toContain('"daily_check_in"')
    expect(csv).toContain('"balance_correction"')
    expect(csv).toContain('"optional_expense"')
    expect(csv).toContain('"affordability_check"')
    expect(csv).toContain('"category"')
    expect(csv).toContain('"settings"')
    expect(csv).toContain('""debtProductType"":""installment_loan""')
    expect(csv).toContain('""debtPayoffAmount"":5000')
    expect(csv).toContain('""fundingSource"":""financial_protection""')
    expect(csv).toContain('"2026-07-14T09:00:00.000Z"')
    expect(csv).not.toContain('internal-undo-must-not-export')
  })

  it('quotes cells and neutralizes spreadsheet formula prefixes in user text', () => {
    const csv = serializeAppDataCsv(createSnapshot(), 'ru')

    expect(csv).toContain('"\'=SUM(1,2)"')
    expect(csv).toContain('"\'+не формула"')
    expect(csv).toContain('"\'@пользователь"')
    expect(csv).toContain('"{""kind"":""debt_payment""')
  })
})
