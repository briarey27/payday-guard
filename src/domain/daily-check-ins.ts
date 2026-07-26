import type { DailyCheckIn, ISODateString } from '@/domain/types'
import { toDateKey } from '@/shared/lib/date'

const MONEY_PRECISION = 100

function roundMoney(value: number) {
  return Math.round((value + Number.EPSILON) * MONEY_PRECISION) / MONEY_PRECISION
}

export function getDailyCheckInId(date: ISODateString | string) {
  return `daily-check-in:${toDateKey(date)}`
}

export function classifyDailyCheckInSpend(
  dailyLimitSnapshot: number,
  estimatedSpendAmount: number,
): Pick<DailyCheckIn, 'status' | 'deltaAmount'> {
  const limit = roundMoney(Math.max(0, dailyLimitSnapshot))
  const spend = roundMoney(Math.max(0, estimatedSpendAmount))

  if (spend < limit) {
    return {
      status: 'under_limit',
      deltaAmount: roundMoney(limit - spend),
    }
  }

  if (spend > limit) {
    return {
      status: 'over_limit',
      deltaAmount: roundMoney(spend - limit),
    }
  }

  return {
    status: 'within_limit',
    deltaAmount: undefined,
  }
}

export function getDailyCheckInSpendAmount(
  checkIn: Pick<DailyCheckIn, 'status' | 'dailyLimitSnapshot' | 'deltaAmount'>,
) {
  const deltaAmount = checkIn.deltaAmount ?? 0

  if (checkIn.status === 'under_limit') {
    return Math.max(0, checkIn.dailyLimitSnapshot - deltaAmount)
  }

  if (checkIn.status === 'over_limit') {
    return checkIn.dailyLimitSnapshot + deltaAmount
  }

  return checkIn.dailyLimitSnapshot
}

function getRecordedTimestamp(checkIn: DailyCheckIn) {
  return checkIn.updatedAt || checkIn.recordedAt
}

function getCreatedTimestamp(checkIn: DailyCheckIn) {
  return checkIn.createdAt || checkIn.recordedAt
}

export function normalizeDailyCheckIns(checkIns: DailyCheckIn[]) {
  const byDate = new Map<ISODateString, DailyCheckIn[]>()

  for (const checkIn of checkIns) {
    const date = toDateKey(checkIn.date)
    const entries = byDate.get(date) ?? []
    entries.push(checkIn)
    byDate.set(date, entries)
  }

  return [...byDate.entries()].map(([date, entries]) => {
    const oldest = [...entries].sort((left, right) =>
      getCreatedTimestamp(left).localeCompare(getCreatedTimestamp(right)))[0]
    const latest = [...entries].sort((left, right) =>
      getRecordedTimestamp(right).localeCompare(getRecordedTimestamp(left)))[0]

    if (!oldest || !latest) {
      throw new Error('Daily check-in group cannot be empty.')
    }

    const normalized: DailyCheckIn = {
      ...latest,
      id: getDailyCheckInId(date),
      date,
      dailyLimitSnapshot: oldest.dailyLimitSnapshot,
      createdAt: oldest.createdAt,
    }

    return {
      ...normalized,
      estimatedSpendAmount: getDailyCheckInSpendAmount(normalized),
    }
  })
}
