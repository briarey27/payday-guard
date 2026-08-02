import type { AppLocale } from '@/domain/types'
import { createTranslator } from '@/shared/i18n/messages'
import type { AppDataSnapshot } from '@/storage/contracts'

type CsvCell = boolean | number | string | undefined

interface CsvRow {
  recordType: string
  id: string
  relatedId?: string
  date?: string
  dateTime?: string
  title?: string
  direction?: string
  amount?: number
  status?: string
  recurrence?: string
  category?: string
  note?: string
  details?: string
}

const CSV_COLUMNS = [
  'recordType',
  'id',
  'relatedId',
  'date',
  'dateTime',
  'title',
  'direction',
  'amount',
  'status',
  'recurrence',
  'category',
  'note',
  'details',
] as const satisfies readonly (keyof CsvRow)[]

const FORMULA_PREFIX = /^[\t\r\n ]*[=+\-@]/

function serializeDetails(value: Record<string, CsvCell>) {
  return JSON.stringify(
    Object.fromEntries(Object.entries(value).filter(([, item]) => item !== undefined)),
  )
}

function protectSpreadsheetCell(value: string) {
  return FORMULA_PREFIX.test(value) ? `'${value}` : value
}

function encodeCsvCell(value: CsvCell) {
  const text = typeof value === 'string'
    ? protectSpreadsheetCell(value)
    : value === undefined
      ? ''
      : String(value)

  return `"${text.replaceAll('"', '""')}"`
}

function compareRows(left: CsvRow, right: CsvRow) {
  const leftDate = left.date ?? left.dateTime ?? '\uffff'
  const rightDate = right.date ?? right.dateTime ?? '\uffff'

  return leftDate.localeCompare(rightDate)
    || left.recordType.localeCompare(right.recordType)
    || left.id.localeCompare(right.id)
}

function buildRows(data: AppDataSnapshot): CsvRow[] {
  const checkpointsById = new Map(
    data.financialCheckpoints.map((checkpoint) => [checkpoint.id, checkpoint]),
  )
  const categoriesById = new Map(
    data.categories.map((category) => [category.id, category]),
  )

  return [
    ...data.financialCheckpoints.map<CsvRow>((checkpoint) => ({
      recordType: 'financial_checkpoint',
      id: checkpoint.id,
      date: checkpoint.date,
      dateTime: checkpoint.updatedAt,
      title: checkpoint.title,
      direction: checkpoint.effect,
      amount: checkpoint.amount,
      status: checkpoint.status,
      recurrence: checkpoint.recurrence,
      details: serializeDetails({
        kind: checkpoint.kind,
        dayOfMonth: checkpoint.dayOfMonth,
        resolvedAt: checkpoint.resolvedAt,
        debtProductType: checkpoint.debt?.productType,
        debtPayoffAmount: checkpoint.debt?.payoffAmount,
        debtPlannedEndDate: checkpoint.debt?.plannedEndDate,
        initialSavedAmount: checkpoint.goal?.initialSavedAmount,
        createdAt: checkpoint.createdAt,
      }),
    })),
    ...data.checkpointOccurrenceResolutions.map<CsvRow>((resolution) => {
      const checkpoint = checkpointsById.get(resolution.checkpointId)

      return {
        recordType: resolution.resolutionKind === 'goal_contribution'
          ? 'goal_contribution'
          : 'checkpoint_occurrence',
        id: resolution.id,
        relatedId: resolution.checkpointId,
        date: resolution.occurrenceDate,
        dateTime: resolution.resolvedAt,
        title: checkpoint?.title,
        direction: checkpoint?.effect,
        amount: resolution.amount ?? checkpoint?.amount,
        status: resolution.status,
        recurrence: checkpoint?.recurrence,
        details: serializeDetails({
          resolutionKind: resolution.resolutionKind,
          plannedDate: resolution.plannedDate,
        }),
      }
    }),
    ...data.cashMovements.map<CsvRow>((movement) => ({
      recordType: 'cash_movement',
      id: movement.id,
      dateTime: movement.dateTime,
      direction: movement.direction,
      amount: movement.amount,
      note: movement.note,
      details: serializeDetails({
        fundingSource: movement.fundingSource,
        borrowingRepaymentCheckpointId: movement.borrowingRepaymentCheckpointId,
      }),
    })),
    ...data.dailyCheckIns.map<CsvRow>((checkIn) => ({
      recordType: 'daily_check_in',
      id: checkIn.id,
      date: checkIn.date,
      dateTime: checkIn.recordedAt,
      direction: 'outflow',
      amount: checkIn.estimatedSpendAmount,
      status: checkIn.status,
      note: checkIn.note,
      details: serializeDetails({
        dailyLimitSnapshot: checkIn.dailyLimitSnapshot,
        deltaAmount: checkIn.deltaAmount,
        createdAt: checkIn.createdAt,
        updatedAt: checkIn.updatedAt,
      }),
    })),
    ...data.balanceCorrections.map<CsvRow>((correction) => ({
      recordType: 'balance_correction',
      id: correction.id,
      dateTime: correction.dateTime,
      amount: correction.amount,
      status: correction.reason,
      note: correction.note,
      details: serializeDetails({ createdAt: correction.createdAt }),
    })),
    ...data.optionalExpenses.map<CsvRow>((expense) => ({
      recordType: 'optional_expense',
      id: expense.id,
      relatedId: expense.categoryId,
      dateTime: expense.dateTime,
      direction: 'outflow',
      amount: expense.amount,
      status: expense.necessity,
      category: expense.categoryId ? categoriesById.get(expense.categoryId)?.name : undefined,
      note: expense.note,
      details: serializeDetails({
        createdAt: expense.createdAt,
        updatedAt: expense.updatedAt,
      }),
    })),
    ...data.affordabilityChecks.map<CsvRow>((check) => ({
      recordType: 'affordability_check',
      id: check.id,
      dateTime: check.dateTime,
      amount: check.amount,
      status: check.isTechnicallyAffordable ? 'affordable' : 'not_affordable',
      note: check.message,
      details: serializeDetails({
        isPracticallyDangerous: check.isPracticallyDangerous,
        dailyLimitBeforePurchase: check.dailyLimitBeforePurchase,
        dailyLimitAfterPurchase: check.dailyLimitAfterPurchase,
        minProjectedSurplusAfterPurchase: check.minProjectedSurplusAfterPurchase,
        firstNegativeDate: check.firstNegativeDate,
        createdAt: check.createdAt,
      }),
    })),
    ...data.categories.map<CsvRow>((category) => ({
      recordType: 'category',
      id: category.id,
      title: category.name,
      status: category.kind,
      details: serializeDetails({ isSystem: category.isSystem }),
    })),
    {
      recordType: 'settings',
      id: data.settings.id,
      dateTime: data.settings.updatedAt,
      title: data.settings.displayName,
      status: data.settings.calculationMode,
      details: serializeDetails({
        locale: data.settings.locale,
        theme: data.settings.theme,
        activePlanningTargetId: data.settings.activePlanningTargetId,
        reserveBuffer: data.settings.reserveBuffer,
        lowDailyThreshold: data.settings.lowDailyThreshold,
        forecastHorizonDays: data.settings.forecastHorizonDays,
        roundingMode: data.settings.roundingMode,
        includeTodayAsSpendDay: data.settings.includeTodayAsSpendDay,
        missedCheckInGraceDays: data.settings.missedCheckInGraceDays,
        missedCheckInPolicy: data.settings.missedCheckInPolicy,
        createdAt: data.settings.createdAt,
      }),
    },
  ].sort(compareRows)
}

export function serializeAppDataCsv(data: AppDataSnapshot, locale: AppLocale) {
  const t = createTranslator(locale)
  const header = CSV_COLUMNS.map((column) => encodeCsvCell(t(`csv.header.${column}`))).join(',')
  const rows = buildRows(data).map((row) => (
    CSV_COLUMNS.map((column) => encodeCsvCell(row[column])).join(',')
  ))

  return `\uFEFF${[header, ...rows].join('\r\n')}\r\n`
}
