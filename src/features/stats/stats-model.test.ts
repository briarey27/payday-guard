import { describe, expect, it } from 'vitest'

import type { Category, Expense } from '@/domain/types'
import { buildSpendingStats } from '@/features/stats/stats-model'

const categories: Category[] = [
  { id: 'groceries', name: 'Groceries', kind: 'essential', isSystem: true },
  { id: 'takeout', name: 'Takeout', kind: 'optional', isSystem: true },
  { id: 'impulse', name: 'Impulse', kind: 'harmful', isSystem: true },
]

const expenses: Expense[] = [
  {
    id: 'expense-1',
    amount: 100,
    date: '2026-04-10',
    categoryId: 'groceries',
    necessity: 'essential',
    createdAt: '2026-04-10T00:00:00.000Z',
    updatedAt: '2026-04-10T00:00:00.000Z',
  },
  {
    id: 'expense-2',
    amount: 50,
    date: '2026-04-08',
    categoryId: 'takeout',
    necessity: 'optional',
    createdAt: '2026-04-08T00:00:00.000Z',
    updatedAt: '2026-04-08T00:00:00.000Z',
  },
  {
    id: 'expense-3',
    amount: 25,
    date: '2026-03-20',
    categoryId: 'impulse',
    necessity: 'harmful',
    createdAt: '2026-03-20T00:00:00.000Z',
    updatedAt: '2026-03-20T00:00:00.000Z',
  },
]

describe('stats-model', () => {
  it('builds totals, shares, and recent spending windows', () => {
    const stats = buildSpendingStats(categories, expenses, '2026-04-10')

    expect(stats.totalSpent).toBe(175)
    expect(stats.spentLast7Days).toBe(150)
    expect(Math.round(stats.averageExpense)).toBe(58)
    expect(stats.topCategory?.name).toBe('Groceries')
    expect(stats.categoryStats[0]?.share).toBeCloseTo(100 / 175)
    expect(stats.spendingSplit.find((entry) => entry.kind === 'harmful')?.total).toBe(25)
    expect(stats.recentExpenses[0]?.id).toBe('expense-1')
    expect(stats.recentExpenses[0]?.categoryName).toBe('Groceries')
  })
})
