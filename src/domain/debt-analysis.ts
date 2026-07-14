import type { FinancialCheckpoint, ISODateString } from '@/domain/types'
import { compareDateKeys, parseDateKey, toDateKey } from '@/shared/lib/date'

export interface DebtProjection {
  payoffAmount: number
  potentialDifference: number
  remainingPaymentCount: number
  remainingPaymentsTotal: number
  scheduleShortfall: number
}

function getDaysInMonth(year: number, monthIndex: number) {
  return new Date(Date.UTC(year, monthIndex + 1, 0)).getUTCDate()
}

function getRemainingPaymentCount(
  today: ISODateString,
  endDate: ISODateString,
  dayOfMonth: number,
) {
  const todayKey = toDateKey(today)
  const endKey = toDateKey(endDate)

  if (compareDateKeys(endKey, todayKey) < 0) {
    return 0
  }

  const start = parseDateKey(todayKey)
  const end = parseDateKey(endKey)
  let count = 0

  for (
    let monthOffset = 0;
    monthOffset <= ((end.getUTCFullYear() - start.getUTCFullYear()) * 12) + end.getUTCMonth() - start.getUTCMonth();
    monthOffset += 1
  ) {
    const month = new Date(Date.UTC(start.getUTCFullYear(), start.getUTCMonth() + monthOffset, 1))
    const occurrenceDay = Math.min(dayOfMonth, getDaysInMonth(month.getUTCFullYear(), month.getUTCMonth()))
    const occurrence = toDateKey(
      new Date(Date.UTC(month.getUTCFullYear(), month.getUTCMonth(), occurrenceDay)).toISOString(),
    )

    if (compareDateKeys(occurrence, todayKey) >= 0 && compareDateKeys(occurrence, endKey) <= 0) {
      count += 1
    }
  }

  return count
}

export function calculateDebtProjection(
  checkpoint: FinancialCheckpoint,
  today: ISODateString,
): DebtProjection | null {
  if (
    checkpoint.kind !== 'debt_payment' ||
    !checkpoint.debt ||
    checkpoint.debt.productType !== 'installment_loan' ||
    !Number.isFinite(checkpoint.amount) ||
    checkpoint.amount <= 0 ||
    !Number.isFinite(checkpoint.dayOfMonth) ||
    !checkpoint.dayOfMonth ||
    !checkpoint.debt.plannedEndDate ||
    !Number.isFinite(checkpoint.debt.payoffAmount) ||
    !checkpoint.debt.payoffAmount ||
    checkpoint.debt.payoffAmount <= 0
  ) {
    return null
  }

  const remainingPaymentCount = getRemainingPaymentCount(today, checkpoint.debt.plannedEndDate, checkpoint.dayOfMonth)
  const remainingPaymentsTotal = checkpoint.amount * remainingPaymentCount
  const potentialDifference = remainingPaymentsTotal - checkpoint.debt.payoffAmount

  return {
    payoffAmount: checkpoint.debt.payoffAmount,
    potentialDifference: Math.max(0, potentialDifference),
    remainingPaymentCount,
    remainingPaymentsTotal,
    scheduleShortfall: Math.max(0, -potentialDifference),
  }
}
