import type { CalculationSnapshot } from '@/domain/engine/calculation-engine'
import type { ISODateString, IncomeEvent, Obligation } from '@/domain/types'
import {
  addMonths,
  compareDateKeys,
  diffInCalendarDays,
  parseDateKey,
  resolveMonthlyDate,
  startOfMonth,
  toDateKey,
} from '@/shared/lib/date'

export interface TodayUpcomingItem {
  amount: number
  date: ISODateString
  daysAway: number
  id: string
  title: string
}

export interface TodayOverviewData {
  recommendationDebtTitle: string | null
  upcomingIncomes: TodayUpcomingItem[]
  upcomingObligations: TodayUpcomingItem[]
}

function sortUpcomingItems(items: TodayUpcomingItem[]) {
  return [...items].sort(
    (left, right) =>
      compareDateKeys(left.date, right.date) || left.title.localeCompare(right.title),
  )
}

function getEffectiveStartDate(today: ISODateString, createdAt: string) {
  const createdDate = toDateKey(createdAt)
  return compareDateKeys(createdDate, today) > 0 ? createdDate : today
}

function getNextMonthlyOccurrence(
  effectiveStart: ISODateString,
  dayOfMonth: number,
): ISODateString {
  const parsed = parseDateKey(effectiveStart)
  const currentMonthDate = resolveMonthlyDate(
    parsed.getUTCFullYear(),
    parsed.getUTCMonth() + 1,
    dayOfMonth,
  )

  if (compareDateKeys(currentMonthDate, effectiveStart) >= 0) {
    return currentMonthDate
  }

  const nextMonthStart = addMonths(startOfMonth(effectiveStart), 1)
  const nextMonthParsed = parseDateKey(nextMonthStart)

  return resolveMonthlyDate(
    nextMonthParsed.getUTCFullYear(),
    nextMonthParsed.getUTCMonth() + 1,
    dayOfMonth,
  )
}

function listUpcomingIncomes(today: ISODateString, incomes: IncomeEvent[], limit: number) {
  const upcoming: TodayUpcomingItem[] = []

  for (const income of incomes) {
    if (income.status !== 'planned') {
      continue
    }

    if (typeof income.dayOfMonth === 'number') {
      const effectiveStart = getEffectiveStartDate(today, income.createdAt)
      const nextOccurrence = getNextMonthlyOccurrence(effectiveStart, income.dayOfMonth)

      upcoming.push({
        amount: income.amount,
        date: nextOccurrence,
        daysAway: diffInCalendarDays(nextOccurrence, today),
        id: `${income.id}:${nextOccurrence}`,
        title: income.title,
      })
      continue
    }

    if (!income.date || compareDateKeys(income.date, today) < 0) {
      continue
    }

    upcoming.push({
      amount: income.amount,
      date: income.date,
      daysAway: diffInCalendarDays(income.date, today),
      id: income.id,
      title: income.title,
    })
  }

  return sortUpcomingItems(upcoming).slice(0, limit)
}

function listUpcomingObligations(
  today: ISODateString,
  snapshot: CalculationSnapshot,
  limit: number,
) {
  return snapshot.protectedObligations
    .map((obligation) => ({
      amount: obligation.amount,
      date: obligation.dueDate,
      daysAway: diffInCalendarDays(obligation.dueDate, today),
      id: obligation.id,
      title: obligation.title,
    }))
    .slice(0, limit)
}

function getDebtRecommendationTitle(
  today: ISODateString,
  obligations: Obligation[],
  snapshot: CalculationSnapshot,
) {
  if (snapshot.freeCashBeforeNextIncome <= 0) {
    return null
  }

  const debtCandidates = obligations
    .filter((obligation) => obligation.type === 'loan' || obligation.type === 'credit_card')
    .map((obligation) => {
      const nextDate =
        typeof obligation.dayOfMonth === 'number'
          ? getNextMonthlyOccurrence(getEffectiveStartDate(today, obligation.createdAt), obligation.dayOfMonth)
          : obligation.dueDate

      return {
        interestRate: obligation.interestRate ?? -1,
        nextDate: nextDate ?? today,
        title: obligation.title,
      }
    })
    .sort(
      (left, right) =>
        right.interestRate - left.interestRate ||
        compareDateKeys(left.nextDate, right.nextDate) ||
        left.title.localeCompare(right.title),
    )

  return debtCandidates[0]?.title ?? null
}

export function buildTodayOverviewData(
  today: ISODateString,
  incomes: IncomeEvent[],
  obligations: Obligation[],
  snapshot: CalculationSnapshot,
): TodayOverviewData {
  return {
    recommendationDebtTitle: getDebtRecommendationTitle(today, obligations, snapshot),
    upcomingIncomes: listUpcomingIncomes(today, incomes, 3),
    upcomingObligations: listUpcomingObligations(today, snapshot, 4),
  }
}
