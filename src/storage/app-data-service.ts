import { createFinancialPlan, simulatePurchase } from '@/domain/engine/calculation-engine'
import type { AffordabilityResult, CalculationSnapshot } from '@/domain/engine/calculation-engine'
import {
  canActivateFinancialEvent,
  FREE_ACTIVE_FINANCIAL_EVENT_LIMIT,
  type AccessTier,
} from '@/domain/access'
import type {
  BalanceCorrection,
  BalanceCorrectionReason,
  CashMovement,
  CashMovementDirection,
  CashMovementFundingSource,
  Category,
  CategoryKind,
  CheckpointOccurrenceResolution,
  CheckpointEffect,
  CheckpointKind,
  CheckpointStatus,
  DailyCheckIn,
  DailyCheckInStatus,
  FinancialCheckpoint,
  GuidanceProgress,
  GuidanceProgressStatus,
  HistoryUndoAction,
  HistoryUndoEntity,
  HistoryUndoEntry,
  ISODateString,
  OptionalExpense,
  Recurrence,
  RoundingMode,
  Settings,
} from '@/domain/types'
import { DEFAULT_SETTINGS } from '@/domain/constants'
import {
  getDailyCheckInId,
  getDailyCheckInSpendAmount,
} from '@/domain/daily-check-ins'
import { getGoalContributionResolutionId } from '@/domain/goal-contributions'
import {
  exportBackupJson as exportLocalBackupJson,
  importBackupJson as importLocalBackupJson,
  resetAppData as resetLocalAppData,
} from '@/storage/backup'
import type { AppDataSnapshot } from '@/storage/contracts'
import { serializeAppDataCsv } from '@/storage/csv-export'
import { clearBootstrapResetMarker, ensureBootstrapData } from '@/storage/bootstrap'
import { repositories } from '@/storage/repositories'
import { appDatabase } from '@/storage/app-database'
import { detectPreferredLocale } from '@/shared/i18n/locales'
import { compareDateKeys, toDateKey, todayKey } from '@/shared/lib/date'
import { createId } from '@/shared/lib/id'
import { guidanceProgressId } from '@/shared/guidance'

export interface AppDataWithPlan extends AppDataSnapshot {
  snapshot: CalculationSnapshot
}

export class ActiveFinancialEventLimitError extends Error {
  readonly code = 'active_financial_event_limit'
  readonly limit = FREE_ACTIVE_FINANCIAL_EVENT_LIMIT

  constructor() {
    super(`Free access supports up to ${FREE_ACTIVE_FINANCIAL_EVENT_LIMIT} active events.`)
    this.name = 'ActiveFinancialEventLimitError'
  }
}

export class InsufficientFinancialProtectionError extends Error {
  readonly code = 'insufficient_financial_protection'
  readonly availableAmount: number

  constructor(availableAmount: number) {
    super(`Only ${availableAmount} is available in financial protection.`)
    this.name = 'InsufficientFinancialProtectionError'
    this.availableAmount = availableAmount
  }
}

export interface RecordGuidanceProgressInput {
  campaignId: string
  version: number
  status: GuidanceProgressStatus
}

export interface CreateCheckpointInput {
  title: string
  kind: CheckpointKind
  effect: CheckpointEffect
  amount: number
  date?: ISODateString
  dayOfMonth?: number
  recurrence: Recurrence
  status?: CheckpointStatus
  debt?: FinancialCheckpoint['debt']
  goal?: FinancialCheckpoint['goal']
}

export interface UpdateCheckpointInput extends CreateCheckpointInput {
  id: string
  status: CheckpointStatus
}

export interface ResolveCheckpointOccurrenceInput {
  checkpointId: string
  occurrenceDate: ISODateString
  status: CheckpointOccurrenceResolution['status']
  resolvedAt?: string
}

export interface ResolveGoalContributionInput {
  goalId: string
  status: CheckpointOccurrenceResolution['status']
  resolvedAt?: string
}

export interface CreateBalanceCorrectionInput {
  amount: number
  reason?: BalanceCorrectionReason
  note?: string
  dateTime?: string
}

export interface SaveDailyCheckInInput {
  date?: ISODateString
  status: DailyCheckInStatus
  dailyLimitSnapshot: number
  deltaAmount?: number
  note?: string
  recordedAt?: string
}

export interface CreateOptionalExpenseInput {
  amount: number
  date?: ISODateString
  dateTime?: string
  categoryId?: string
  necessity?: OptionalExpense['necessity']
  dailyLimitSnapshot?: number
  note?: string
}

export interface CreateCashMovementInput {
  direction: CashMovementDirection
  amount: number
  dateTime?: string
  note?: string
  fundingSource?: CashMovementFundingSource
  borrowing?: {
    repaymentDate: ISODateString
    repaymentTitle: string
  }
}

export interface CreateCategoryInput {
  name: string
  kind: CategoryKind
}

export interface UpdateCategoryInput extends CreateCategoryInput {
  id: string
}

export interface UpdateSettingsInput {
  displayName?: string
  locale: Settings['locale']
  theme: Settings['theme']
  calculationMode: Settings['calculationMode']
  activePlanningTargetId?: string
  roundingMode: RoundingMode
  reserveBuffer: number
  forecastHorizonDays: number
  includeTodayAsSpendDay: boolean
  lowDailyThreshold: number
  missedCheckInGraceDays: number
  missedCheckInPolicy: Settings['missedCheckInPolicy']
}

export interface PurchaseSimulationInput {
  amount: number
  date?: ISODateString
  note?: string
  categoryId?: string
}

function makeTimestamp() {
  return new Date().toISOString()
}

const HISTORY_UNDO_LIMIT = 5

async function pushHistoryUndoEntry(input: {
  action: HistoryUndoAction
  entity: HistoryUndoEntity
  entityId: string
  previousValue?: unknown
}) {
  const entries = await repositories.historyUndoEntries.list()
  const entry: HistoryUndoEntry = {
    id: createId(),
    action: input.action,
    entity: input.entity,
    entityId: input.entityId,
    previousValueJson: input.previousValue === undefined ? undefined : JSON.stringify(input.previousValue),
    sequence: Math.max(Date.now(), ...entries.map((item) => item.sequence + 1)),
    createdAt: makeTimestamp(),
  }
  const retained = [...entries, entry]
    .sort((left, right) => right.sequence - left.sequence)

  await repositories.historyUndoEntries.put(entry)
  await Promise.all(
    retained.slice(HISTORY_UNDO_LIMIT).map((oldEntry) => repositories.historyUndoEntries.delete(oldEntry.id)),
  )
}

function sortHistoryUndoEntries(entries: HistoryUndoEntry[]) {
  return [...entries].sort((left, right) => right.sequence - left.sequence)
}

function normalizeText(value: string) {
  return value.trim()
}

function buildCheckpointRecord(input: CreateCheckpointInput): FinancialCheckpoint {
  const timestamp = makeTimestamp()
  const status = input.status ?? 'planned'

  return {
    id: createId(),
    title: normalizeText(input.title),
    kind: input.kind,
    effect: input.effect,
    amount: input.amount,
    date: input.date ? toDateKey(input.date) : undefined,
    dayOfMonth: input.dayOfMonth,
    recurrence: input.recurrence,
    status,
    debt: input.kind === 'debt_payment' ? input.debt : undefined,
    goal: input.kind === 'saving_goal'
      ? { initialSavedAmount: Math.max(0, input.goal?.initialSavedAmount ?? 0) }
      : undefined,
    resolvedAt: input.recurrence === 'none' && status === 'completed' ? timestamp : undefined,
    createdAt: timestamp,
    updatedAt: timestamp,
  }
}

function buildUpdatedCheckpointRecord(current: FinancialCheckpoint, input: UpdateCheckpointInput): FinancialCheckpoint {
  const timestamp = makeTimestamp()

  return {
    ...current,
    title: normalizeText(input.title),
    kind: input.kind,
    effect: input.effect,
    amount: input.amount,
    date: input.date ? toDateKey(input.date) : undefined,
    dayOfMonth: input.dayOfMonth,
    recurrence: input.recurrence,
    status: input.status,
    debt: input.kind === 'debt_payment' ? input.debt ?? current.debt : undefined,
    goal: input.kind === 'saving_goal'
      ? { initialSavedAmount: Math.max(0, input.goal?.initialSavedAmount ?? current.goal?.initialSavedAmount ?? 0) }
      : undefined,
    resolvedAt: input.recurrence === 'none' && input.status === 'completed'
      ? current.resolvedAt ?? timestamp
      : undefined,
    updatedAt: timestamp,
  }
}

function buildBalanceCorrectionRecord(input: CreateBalanceCorrectionInput): BalanceCorrection {
  const timestamp = input.dateTime ?? makeTimestamp()

  return {
    id: createId(),
    amount: input.amount,
    dateTime: timestamp,
    reason: input.reason ?? 'manual_correction',
    note: input.note?.trim() || undefined,
    createdAt: timestamp,
  }
}

function buildDailyCheckInRecord(input: SaveDailyCheckInInput, existing?: DailyCheckIn): DailyCheckIn {
  const timestamp = input.recordedAt ?? makeTimestamp()
  const date = toDateKey(input.date ?? todayKey())
  const dailyLimitSnapshot = existing?.dailyLimitSnapshot ?? input.dailyLimitSnapshot
  const nextCheckIn = {
    status: input.status,
    dailyLimitSnapshot,
    deltaAmount: input.deltaAmount,
  }

  return {
    id: getDailyCheckInId(date),
    date,
    recordedAt: timestamp,
    status: input.status,
    dailyLimitSnapshot,
    deltaAmount: input.deltaAmount,
    estimatedSpendAmount: getDailyCheckInSpendAmount(nextCheckIn),
    note: input.note?.trim() || undefined,
    createdAt: existing?.createdAt ?? timestamp,
    updatedAt: timestamp,
  }
}

function buildOptionalExpenseRecord(input: CreateOptionalExpenseInput): OptionalExpense {
  const timestamp = makeTimestamp()

  return {
    id: createId(),
    amount: input.amount,
    date: input.date,
    dateTime: input.dateTime ?? timestamp,
    categoryId: input.categoryId,
    necessity: input.necessity ?? 'unknown',
    dailyLimitSnapshot: input.dailyLimitSnapshot,
    note: input.note?.trim() || undefined,
    createdAt: timestamp,
    updatedAt: timestamp,
  }
}

function buildCashMovementRecord(
  input: CreateCashMovementInput,
  borrowingRepaymentCheckpointId?: string,
): CashMovement {
  const timestamp = input.dateTime ?? makeTimestamp()

  return {
    id: createId(),
    direction: input.direction,
    amount: input.amount,
    dateTime: timestamp,
    note: input.note?.trim() || undefined,
    fundingSource: input.direction === 'outflow'
      ? input.fundingSource ?? 'daily_limit'
      : undefined,
    borrowingRepaymentCheckpointId,
    createdAt: timestamp,
  }
}

function buildBorrowingRepaymentRecord(
  input: NonNullable<CreateCashMovementInput['borrowing']>,
  movement: CashMovement,
): FinancialCheckpoint {
  const timestamp = movement.createdAt

  return {
    id: movement.borrowingRepaymentCheckpointId!,
    title: normalizeText(input.repaymentTitle),
    kind: 'mandatory_payment',
    effect: 'outflow',
    amount: movement.amount,
    date: toDateKey(input.repaymentDate),
    recurrence: 'none',
    status: 'planned',
    linkedCashMovementId: movement.id,
    createdAt: timestamp,
    updatedAt: timestamp,
  }
}

function buildSettingsRecord(current: Settings, input: UpdateSettingsInput): Settings {
  return {
    ...current,
    displayName: input.displayName?.trim() || undefined,
    locale: input.locale,
    theme: input.theme,
    calculationMode: input.calculationMode,
    activePlanningTargetId: input.activePlanningTargetId || undefined,
    roundingMode: input.roundingMode,
    reserveBuffer: input.reserveBuffer,
    forecastHorizonDays: input.forecastHorizonDays,
    includeTodayAsSpendDay: input.includeTodayAsSpendDay,
    lowDailyThreshold: input.lowDailyThreshold,
    missedCheckInGraceDays: input.missedCheckInGraceDays,
    missedCheckInPolicy: input.missedCheckInPolicy,
    updatedAt: makeTimestamp(),
  }
}

function normalizeSettingsRecord(settings: Settings): Settings {
  const timestamp = makeTimestamp()

  return {
    ...DEFAULT_SETTINGS,
    ...settings,
    locale: settings.locale ?? detectPreferredLocale(),
    createdAt: settings.createdAt ?? timestamp,
    updatedAt: settings.updatedAt ?? timestamp,
  }
}

function selectFirstRunPlanningTarget(data: AppDataSnapshot, referenceDate: ISODateString) {
  if (data.settings.activePlanningTargetId) {
    return null
  }

  return [...data.financialCheckpoints]
    .filter((checkpoint) => {
      if (checkpoint.status !== 'planned' || !checkpoint.date) {
        return false
      }

      return checkpoint.effect === 'target_reserve' && compareDateKeys(toDateKey(checkpoint.date), referenceDate) >= 0
    })
    .sort((left, right) => compareDateKeys(left.date ?? referenceDate, right.date ?? referenceDate))[0] ?? null
}

async function persistFirstRunPlanningTarget(data: AppDataSnapshot, referenceDate: ISODateString) {
  const selected = selectFirstRunPlanningTarget(data, referenceDate)

  if (!selected) {
    return data
  }

  const nextSettings = {
    ...data.settings,
    activePlanningTargetId: selected.id,
    updatedAt: makeTimestamp(),
  }

  await repositories.settings.put(nextSettings)

  return {
    ...data,
    settings: nextSettings,
  }
}

function buildPlanFromData(data: AppDataSnapshot, referenceDate: ISODateString): AppDataWithPlan {
  const snapshot = createFinancialPlan({
    today: referenceDate,
    checkpoints: data.financialCheckpoints,
    checkpointOccurrenceResolutions: data.checkpointOccurrenceResolutions,
    balanceCorrections: data.balanceCorrections,
    dailyCheckIns: data.dailyCheckIns,
    cashMovements: data.cashMovements,
    optionalExpenses: data.optionalExpenses,
    settings: data.settings,
  })

  return {
    ...data,
    snapshot,
  }
}

async function reloadWithPlan(referenceDate: ISODateString) {
  return loadAppDataWithPlan(referenceDate)
}

async function writeAndReload(
  work: () => Promise<unknown>,
  referenceDate: ISODateString,
): Promise<AppDataWithPlan> {
  await ensureBootstrapData()
  await work()

  return reloadWithPlan(referenceDate)
}

async function withLoadedDataAndReload(
  work: (data: AppDataSnapshot) => Promise<unknown>,
  referenceDate: ISODateString,
): Promise<AppDataWithPlan> {
  const data = await loadAppData(referenceDate)
  await work(data)

  return reloadWithPlan(referenceDate)
}

export async function loadAppData(referenceDate = todayKey()): Promise<AppDataSnapshot> {
  await ensureBootstrapData()

  const [
    financialCheckpoints,
    guidanceProgress,
    historyUndoEntries,
    checkpointOccurrenceResolutions,
    dailyCheckIns,
    balanceCorrections,
    cashMovements,
    optionalExpenses,
    affordabilityChecks,
    categories,
    settings,
  ] = await Promise.all([
    repositories.financialCheckpoints.list(),
    repositories.guidanceProgress.list(),
    repositories.historyUndoEntries.list(),
    repositories.checkpointOccurrenceResolutions.list(),
    repositories.dailyCheckIns.list(),
    repositories.balanceCorrections.list(),
    repositories.cashMovements.list(),
    repositories.optionalExpenses.list(),
    repositories.affordabilityChecks.list(),
    repositories.categories.list(),
    repositories.settings.get('default'),
  ])

  if (!settings) {
    throw new Error('Default settings are missing from the local store.')
  }

  const data = {
    financialCheckpoints,
    guidanceProgress,
    historyUndoEntries: sortHistoryUndoEntries(historyUndoEntries),
    checkpointOccurrenceResolutions,
    dailyCheckIns,
    balanceCorrections,
    cashMovements,
    optionalExpenses,
    affordabilityChecks,
    categories,
    settings: normalizeSettingsRecord(settings),
  }

  return persistFirstRunPlanningTarget(data, referenceDate)
}

export async function recordGuidanceProgress(
  input: RecordGuidanceProgressInput,
): Promise<GuidanceProgress[]> {
  await ensureBootstrapData()
  const timestamp = new Date().toISOString()

  await repositories.guidanceProgress.put({
    id: guidanceProgressId(input.campaignId, input.version),
    campaignId: input.campaignId,
    version: input.version,
    status: input.status,
    shownAt: timestamp,
    updatedAt: timestamp,
  })

  return repositories.guidanceProgress.list()
}

export async function loadAppDataWithPlan(referenceDate = todayKey()): Promise<AppDataWithPlan> {
  const data = await loadAppData(referenceDate)
  return buildPlanFromData(data, referenceDate)
}

export async function addCheckpointAndRecalculate(
  input: CreateCheckpointInput,
  referenceDate = todayKey(),
  accessTier: AccessTier = 'free',
): Promise<AppDataWithPlan> {
  return withLoadedDataAndReload(async (data) => {
    if (
      input.status !== 'archived' &&
      !canActivateFinancialEvent(data.financialCheckpoints, accessTier)
    ) {
      throw new ActiveFinancialEventLimitError()
    }

    await repositories.financialCheckpoints.put(buildCheckpointRecord(input))
  }, referenceDate)
}

export async function updateCheckpointAndRecalculate(
  input: UpdateCheckpointInput,
  referenceDate = todayKey(),
  accessTier: AccessTier = 'free',
): Promise<AppDataWithPlan> {
  return withLoadedDataAndReload(async (data) => {
    const current = data.financialCheckpoints.find((checkpoint) => checkpoint.id === input.id)

    if (!current) {
      throw new Error('Checkpoint was not found.')
    }

    if (
      current.status === 'archived' &&
      input.status !== 'archived' &&
      !canActivateFinancialEvent(data.financialCheckpoints, accessTier, current.id)
    ) {
      throw new ActiveFinancialEventLimitError()
    }

    await repositories.financialCheckpoints.put(buildUpdatedCheckpointRecord(current, input))
  }, referenceDate)
}

export async function deleteCheckpointAndRecalculate(
  id: string,
  referenceDate = todayKey(),
): Promise<AppDataWithPlan> {
  return withLoadedDataAndReload(async (data) => {
    await Promise.all([
      repositories.financialCheckpoints.delete(id),
      ...data.checkpointOccurrenceResolutions
        .filter((resolution) => resolution.checkpointId === id)
        .map((resolution) => repositories.checkpointOccurrenceResolutions.delete(resolution.id)),
    ])
  }, referenceDate)
}

export async function resolveCheckpointOccurrenceAndRecalculate(
  input: ResolveCheckpointOccurrenceInput,
  referenceDate = todayKey(),
): Promise<AppDataWithPlan> {
  const occurrenceDate = toDateKey(input.occurrenceDate)
  const resolvedAt = input.resolvedAt ?? makeTimestamp()

  return withLoadedDataAndReload(async (data) => {
    const checkpoint = data.financialCheckpoints.find((item) => item.id === input.checkpointId)

    if (!checkpoint) {
      throw new Error('Checkpoint was not found.')
    }

    if (checkpoint.recurrence === 'none') {
      if (!checkpoint.date || toDateKey(checkpoint.date) !== occurrenceDate) {
        throw new Error('Checkpoint occurrence date does not match.')
      }

      const updatedCheckpoint: FinancialCheckpoint = {
        ...checkpoint,
        status: input.status,
        resolvedAt: input.status === 'completed' ? resolvedAt : undefined,
        updatedAt: resolvedAt,
      }

      await appDatabase.transaction(
        'rw',
        [appDatabase.financialCheckpoints, appDatabase.historyUndoEntries],
        async () => {
          await repositories.financialCheckpoints.put(updatedCheckpoint)
          await pushHistoryUndoEntry({
            action: 'checkpoint_resolved',
            entity: 'financialCheckpoints',
            entityId: checkpoint.id,
            previousValue: checkpoint,
          })
        },
      )
      return
    }

    const resolution: CheckpointOccurrenceResolution = {
      id: `${input.checkpointId}:${occurrenceDate}`,
      checkpointId: input.checkpointId,
      occurrenceDate,
      status: input.status,
      resolvedAt,
    }

    await appDatabase.transaction(
      'rw',
      [appDatabase.checkpointOccurrenceResolutions, appDatabase.historyUndoEntries],
      async () => {
        const previous = await repositories.checkpointOccurrenceResolutions.get(resolution.id)
        await repositories.checkpointOccurrenceResolutions.put(resolution)
        await pushHistoryUndoEntry({
          action: 'checkpoint_occurrence_resolved',
          entity: 'checkpointOccurrenceResolutions',
          entityId: resolution.id,
          previousValue: previous,
        })
      },
    )
  }, referenceDate)
}

export async function resolveGoalContributionAndRecalculate(
  input: ResolveGoalContributionInput,
  referenceDate = todayKey(),
): Promise<AppDataWithPlan> {
  const resolvedAt = input.resolvedAt ?? makeTimestamp()

  return withLoadedDataAndReload(async (data) => {
    const plan = buildPlanFromData(data, referenceDate).snapshot.activeGoalContribution

    if (!plan || plan.goalId !== input.goalId) {
      throw new Error('Active savings goal contribution was not found.')
    }

    if (
      (plan.status !== 'planned' && plan.status !== 'overdue') ||
      plan.contributionAmount <= 0 ||
      !plan.contributionDate
    ) {
      throw new Error('Savings goal contribution is not waiting for a decision.')
    }

    const resolution: CheckpointOccurrenceResolution = {
      id: getGoalContributionResolutionId(plan.goalId, plan.period),
      checkpointId: plan.goalId,
      occurrenceDate: plan.period,
      status: input.status,
      resolutionKind: 'goal_contribution',
      amount: plan.contributionAmount,
      plannedDate: plan.contributionDate,
      resolvedAt,
    }

    await appDatabase.transaction(
      'rw',
      [appDatabase.checkpointOccurrenceResolutions, appDatabase.historyUndoEntries],
      async () => {
        const previous = await repositories.checkpointOccurrenceResolutions.get(resolution.id)
        await repositories.checkpointOccurrenceResolutions.put(resolution)
        await pushHistoryUndoEntry({
          action: 'checkpoint_occurrence_resolved',
          entity: 'checkpointOccurrenceResolutions',
          entityId: resolution.id,
          previousValue: previous,
        })
      },
    )
  }, referenceDate)
}

export async function addBalanceCorrectionAndRecalculate(
  input: CreateBalanceCorrectionInput,
  referenceDate = todayKey(),
): Promise<AppDataWithPlan> {
  const record = buildBalanceCorrectionRecord(input)

  return writeAndReload(async () => {
    await appDatabase.transaction(
      'rw',
      [appDatabase.balanceCorrections, appDatabase.historyUndoEntries],
      async () => {
        await repositories.balanceCorrections.put(record)
        await pushHistoryUndoEntry({
          action: 'balance_correction_saved',
          entity: 'balanceCorrections',
          entityId: record.id,
        })
      },
    )
  }, referenceDate)
}

export async function saveDailyCheckInAndRecalculate(
  input: SaveDailyCheckInInput,
  referenceDate = todayKey(),
): Promise<AppDataWithPlan> {
  return withLoadedDataAndReload(async (data) => {
    const date = toDateKey(input.date ?? referenceDate)
    const existing = data.dailyCheckIns.find((checkIn) => checkIn.date === date)
    const record = buildDailyCheckInRecord({ ...input, date }, existing)
    await appDatabase.transaction(
      'rw',
      [appDatabase.dailyCheckIns, appDatabase.historyUndoEntries],
      async () => {
        await repositories.dailyCheckIns.put(record)
        await pushHistoryUndoEntry({
          action: 'daily_check_in_saved',
          entity: 'dailyCheckIns',
          entityId: record.id,
          previousValue: existing,
        })
      },
    )
  }, referenceDate)
}

export async function addOptionalExpenseAndRecalculate(
  input: CreateOptionalExpenseInput,
  referenceDate = todayKey(),
): Promise<AppDataWithPlan> {
  if (!Number.isFinite(input.amount) || input.amount <= 0) {
    throw new Error('Expense amount must be greater than zero.')
  }

  const record = buildOptionalExpenseRecord(input)

  return writeAndReload(async () => {
    await appDatabase.transaction(
      'rw',
      [appDatabase.optionalExpenses, appDatabase.historyUndoEntries],
      async () => {
        await repositories.optionalExpenses.put(record)
        await pushHistoryUndoEntry({
          action: 'optional_expense_saved',
          entity: 'optionalExpenses',
          entityId: record.id,
        })
      },
    )
  }, referenceDate)
}

export async function addCashMovementAndRecalculate(
  input: CreateCashMovementInput,
  referenceDate = todayKey(),
  accessTier: AccessTier = 'free',
): Promise<AppDataWithPlan> {
  if (!Number.isFinite(input.amount) || input.amount <= 0) {
    throw new Error('Cash movement amount must be greater than zero.')
  }

  if (input.borrowing && input.direction !== 'inflow') {
    throw new Error('Borrowed money must be recorded as an inflow.')
  }

  if (input.direction === 'inflow' && input.fundingSource) {
    throw new Error('Cash inflows cannot use an outflow funding source.')
  }

  const repaymentTitle = input.borrowing?.repaymentTitle.trim()

  if (input.borrowing && (!input.borrowing.repaymentDate || !repaymentTitle)) {
    throw new Error('Borrowing repayment date and title are required.')
  }

  const repaymentId = input.borrowing ? createId() : undefined
  const record = buildCashMovementRecord(input, repaymentId)
  const repayment = input.borrowing
    ? buildBorrowingRepaymentRecord(input.borrowing, record)
    : null

  if (
    repayment &&
    compareDateKeys(repayment.date!, toDateKey(record.dateTime)) < 0
  ) {
    throw new Error('Borrowing repayment date cannot be before the receipt date.')
  }

  return withLoadedDataAndReload(async (data) => {
    if (record.fundingSource === 'financial_protection') {
      const availableAmount = Math.max(
        0,
        buildPlanFromData(data, referenceDate).snapshot.minProjectedSurplus,
      )

      if (record.amount > availableAmount) {
        throw new InsufficientFinancialProtectionError(availableAmount)
      }
    }

    if (repayment && !canActivateFinancialEvent(data.financialCheckpoints, accessTier)) {
      throw new ActiveFinancialEventLimitError()
    }

    const tables = repayment
      ? [appDatabase.cashMovements, appDatabase.financialCheckpoints, appDatabase.historyUndoEntries]
      : [appDatabase.cashMovements, appDatabase.historyUndoEntries]

    await appDatabase.transaction(
      'rw',
      tables,
      async () => {
        await repositories.cashMovements.put(record)
        if (repayment) {
          await repositories.financialCheckpoints.put(repayment)
        }
        await pushHistoryUndoEntry({
          action: 'cash_movement_saved',
          entity: 'cashMovements',
          entityId: record.id,
        })
      },
    )
  }, referenceDate)
}

export async function undoLastHistoryActionAndRecalculate(
  referenceDate = todayKey(),
): Promise<AppDataWithPlan> {
  return writeAndReload(async () => {
    const latest = sortHistoryUndoEntries(await repositories.historyUndoEntries.list())[0]

    if (!latest) {
      return
    }

    const targetTable = appDatabase[latest.entity]
    const movement = latest.entity === 'cashMovements'
      ? await repositories.cashMovements.get(latest.entityId)
      : undefined
    const linkedRepaymentId = movement?.borrowingRepaymentCheckpointId
    const tables = linkedRepaymentId
      ? [targetTable, appDatabase.financialCheckpoints, appDatabase.historyUndoEntries]
      : [targetTable, appDatabase.historyUndoEntries]

    await appDatabase.transaction('rw', tables, async () => {
      const previousValue = latest.previousValueJson
        ? JSON.parse(latest.previousValueJson) as unknown
        : undefined
      const repository = repositories[latest.entity] as typeof repositories.dailyCheckIns

      if (previousValue === undefined) {
        await repository.delete(latest.entityId)
        if (linkedRepaymentId) {
          await repositories.financialCheckpoints.delete(linkedRepaymentId)
        }
      } else {
        await repository.put(previousValue as never)
      }

      await repositories.historyUndoEntries.delete(latest.id)
    })
  }, referenceDate)
}

function normalizeCategoryName(name: string) {
  return name.trim()
}

function normalizeCategoryIdentity(name: string) {
  return normalizeCategoryName(name).toLocaleLowerCase()
}

function validateCategoryName(
  categories: Category[],
  name: string,
  excludedCategoryId?: string,
) {
  const normalizedName = normalizeCategoryName(name)

  if (!normalizedName) {
    throw new Error('Category name is required.')
  }

  const identity = normalizeCategoryIdentity(normalizedName)
  const duplicate = categories.some((category) => (
    category.id !== excludedCategoryId &&
    normalizeCategoryIdentity(category.name) === identity
  ))

  if (duplicate) {
    throw new Error('A category with this name already exists.')
  }

  return normalizedName
}

export async function addCategoryAndRecalculate(
  input: CreateCategoryInput,
  referenceDate = todayKey(),
): Promise<AppDataWithPlan> {
  return withLoadedDataAndReload(async (data) => {
    const name = validateCategoryName(data.categories, input.name)

    await repositories.categories.put({
      id: createId(),
      name,
      kind: input.kind,
      isSystem: false,
    })
  }, referenceDate)
}

export async function updateCategoryAndRecalculate(
  input: UpdateCategoryInput,
  referenceDate = todayKey(),
): Promise<AppDataWithPlan> {
  return withLoadedDataAndReload(async (data) => {
    const current = data.categories.find((category) => category.id === input.id)

    if (!current) {
      throw new Error('Category was not found.')
    }

    if (current.isSystem) {
      throw new Error('System categories cannot be edited.')
    }

    const name = validateCategoryName(data.categories, input.name, current.id)

    await repositories.categories.put({
      ...current,
      name,
      kind: input.kind,
    })
  }, referenceDate)
}

export async function deleteCategoryAndRecalculate(
  id: string,
  referenceDate = todayKey(),
): Promise<AppDataWithPlan> {
  return withLoadedDataAndReload(async (data) => {
    const category = data.categories.find((item) => item.id === id)

    if (!category) {
      throw new Error('Category was not found.')
    }

    if (category.isSystem) {
      throw new Error('System categories cannot be deleted.')
    }

    if (data.optionalExpenses.some((expense) => expense.categoryId === id)) {
      throw new Error('This category is already used by saved expenses.')
    }

    await repositories.categories.delete(id)
  }, referenceDate)
}

export async function updateSettingsAndRecalculate(
  input: UpdateSettingsInput,
  referenceDate = todayKey(),
): Promise<AppDataWithPlan> {
  return withLoadedDataAndReload(async (data) => {
    await repositories.settings.put(buildSettingsRecord(data.settings, input))
  }, referenceDate)
}

export async function simulatePurchaseWithPlan(
  input: PurchaseSimulationInput,
  referenceDate = todayKey(),
): Promise<AffordabilityResult> {
  const data = await loadAppData(referenceDate)

  return simulatePurchase(
    {
      today: referenceDate,
      checkpoints: data.financialCheckpoints,
      checkpointOccurrenceResolutions: data.checkpointOccurrenceResolutions,
      balanceCorrections: data.balanceCorrections,
      dailyCheckIns: data.dailyCheckIns,
      cashMovements: data.cashMovements,
      optionalExpenses: data.optionalExpenses,
      settings: data.settings,
    },
    input,
  )
}

export async function exportAppBackupJson(): Promise<string> {
  await ensureBootstrapData()
  return exportLocalBackupJson()
}

export async function exportAppDataCsv(referenceDate = todayKey()): Promise<string> {
  const data = await loadAppData(referenceDate)
  return serializeAppDataCsv(data, data.settings.locale)
}

export async function importAppBackupJson(
  json: string,
  referenceDate = todayKey(),
): Promise<AppDataWithPlan> {
  return writeAndReload(() => importLocalBackupJson(json), referenceDate)
}

export async function resetAppDataAndRecalculate(
  referenceDate = todayKey(),
): Promise<AppDataWithPlan> {
  clearBootstrapResetMarker()
  await resetLocalAppData()

  return reloadWithPlan(referenceDate)
}
