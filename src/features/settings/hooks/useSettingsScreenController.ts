import { type FormEvent, useMemo, useState } from 'react'

import { useAppStore } from '@/app/state/app-store'
import { appStoreSelectors } from '@/app/state/app-store.selectors'
import type { AppLocale, IncomeEvent, Obligation } from '@/domain/types'
import { useI18n } from '@/shared/i18n/useI18n'

function hasPositiveAmount(amount: number) {
  return Number.isFinite(amount) && amount > 0
}

function hasValidDayOfMonth(dayOfMonth: number) {
  return Number.isInteger(dayOfMonth) && dayOfMonth >= 1 && dayOfMonth <= 31
}

function readText(formData: FormData, key: string) {
  return String(formData.get(key) ?? '').trim()
}

function readNumber(formData: FormData, key: string) {
  const raw = String(formData.get(key) ?? '').trim()
  return raw ? Number(raw) : Number.NaN
}

function readOptionalNumber(formData: FormData, key: string) {
  const raw = String(formData.get(key) ?? '').trim()
  return raw ? Number(raw) : undefined
}

function isMonthlyIncomeTemplate(income: IncomeEvent) {
  return income.status === 'planned' && typeof income.dayOfMonth === 'number'
}

function isMonthlyObligationTemplate(obligation: Obligation) {
  return typeof obligation.dayOfMonth === 'number'
}

function isDebtType(type: Obligation['type']) {
  return type === 'loan' || type === 'credit_card'
}

function sortMonthlyIncomes(incomes: IncomeEvent[]) {
  return [...incomes].sort(
    (left, right) => (left.dayOfMonth ?? 99) - (right.dayOfMonth ?? 99) || left.title.localeCompare(right.title),
  )
}

function sortMonthlyObligations(obligations: Obligation[]) {
  return [...obligations].sort(
    (left, right) => (left.dayOfMonth ?? 99) - (right.dayOfMonth ?? 99) || left.title.localeCompare(right.title),
  )
}

function sortLegacyByUpdatedAt<T extends { updatedAt: string }>(items: T[], limit = 6) {
  return [...items].sort((left, right) => right.updatedAt.localeCompare(left.updatedAt)).slice(0, limit)
}

export function useSettingsScreenController() {
  const { localizeMessage, t } = useI18n()
  const settings = useAppStore(appStoreSelectors.settings)
  const snapshot = useAppStore(appStoreSelectors.snapshot)
  const incomes = useAppStore(appStoreSelectors.incomes)
  const obligations = useAppStore(appStoreSelectors.obligations)
  const actionErrorMessage = useAppStore(appStoreSelectors.actionErrorMessage)
  const addIncome = useAppStore(appStoreSelectors.addIncome)
  const updateIncome = useAppStore(appStoreSelectors.updateIncome)
  const deleteIncome = useAppStore(appStoreSelectors.deleteIncome)
  const addObligation = useAppStore(appStoreSelectors.addObligation)
  const updateObligation = useAppStore(appStoreSelectors.updateObligation)
  const deleteObligation = useAppStore(appStoreSelectors.deleteObligation)
  const updateSettings = useAppStore(appStoreSelectors.updateSettings)
  const exportBackupJson = useAppStore(appStoreSelectors.exportBackupJson)
  const importBackupJson = useAppStore(appStoreSelectors.importBackupJson)

  const [notice, setNotice] = useState<string | null>(null)
  const [pendingAction, setPendingAction] = useState<string | null>(null)
  const [editingIncomeId, setEditingIncomeId] = useState<string | null>(null)
  const [editingObligationId, setEditingObligationId] = useState<string | null>(null)
  const [exportedJson, setExportedJson] = useState('')
  const [importJson, setImportJson] = useState('')

  const monthlyIncomeTemplates = useMemo(
    () => sortMonthlyIncomes(incomes.filter(isMonthlyIncomeTemplate)),
    [incomes],
  )
  const legacyIncomes = useMemo(
    () => sortLegacyByUpdatedAt(incomes.filter((income) => !isMonthlyIncomeTemplate(income))),
    [incomes],
  )
  const monthlyObligations = useMemo(
    () => sortMonthlyObligations(obligations.filter(isMonthlyObligationTemplate)),
    [obligations],
  )
  const legacyObligations = useMemo(
    () => sortLegacyByUpdatedAt(obligations.filter((obligation) => !isMonthlyObligationTemplate(obligation))),
    [obligations],
  )

  async function runManagedAction(actionKey: string, work: () => Promise<void>, successMessage: string) {
    setNotice(null)
    setPendingAction(actionKey)

    try {
      await work()
      setNotice(successMessage)
      return true
    } finally {
      setPendingAction(null)
    }
  }

  async function handleAppSettingsSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (!settings) {
      return false
    }

    const formData = new FormData(event.currentTarget)
    const locale = readText(formData, 'locale') as AppLocale
    const theme = readText(formData, 'theme') as typeof settings.theme
    const currentBalanceText = readText(formData, 'currentBalance')
    const baselineCurrentBalance = readNumber(formData, 'baselineCurrentBalance')
    const currentBalanceValue = currentBalanceText ? Number(currentBalanceText) : Number.NaN
    const currentBalanceCorrection =
      Number.isFinite(currentBalanceValue) &&
      (!Number.isFinite(baselineCurrentBalance) || Math.abs(currentBalanceValue - baselineCurrentBalance) >= 0.005)
        ? currentBalanceValue
        : undefined

    return runManagedAction(
      'settings-app',
      async () => {
        await updateSettings({
          locale,
          theme,
          currency: settings.currency,
          currentBalanceCorrection,
          roundingMode: settings.roundingMode,
          reserveBuffer: settings.reserveBuffer,
          forecastHorizonDays: settings.forecastHorizonDays,
          includeTodayInDivision: settings.includeTodayInDivision,
          lowDailyThreshold: settings.lowDailyThreshold,
        })
      },
      t('message.settingsSaved'),
    )
  }

  async function handleIncomeCreate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const formData = new FormData(event.currentTarget)
    const title = readText(formData, 'title')
    const amount = readNumber(formData, 'amount')
    const dayOfMonth = readNumber(formData, 'dayOfMonth')

    if (!title || !hasPositiveAmount(amount) || !hasValidDayOfMonth(dayOfMonth)) {
      setNotice(t('message.monthlyIncomeRequired'))
      return false
    }

    return runManagedAction(
      'monthly-income-create',
      async () => {
        await addIncome({
          title,
          amount,
          dayOfMonth,
          status: 'planned',
          recurrence: 'monthly',
        })
        event.currentTarget.reset()
      },
      t('message.incomeSaved'),
    )
  }

  async function handleIncomeUpdate(event: FormEvent<HTMLFormElement>, incomeId: string) {
    event.preventDefault()
    const current = monthlyIncomeTemplates.find((income) => income.id === incomeId)

    if (!current) {
      return false
    }

    const formData = new FormData(event.currentTarget)
    const title = readText(formData, 'title')
    const amount = readNumber(formData, 'amount')
    const dayOfMonth = readNumber(formData, 'dayOfMonth')

    if (!title || !hasPositiveAmount(amount) || !hasValidDayOfMonth(dayOfMonth)) {
      setNotice(t('message.monthlyIncomeRequired'))
      return false
    }

    return runManagedAction(
      `monthly-income-update:${incomeId}`,
      async () => {
        await updateIncome({
          id: incomeId,
          title,
          amount,
          dayOfMonth,
          date: undefined,
          status: 'planned',
          recurrence: 'monthly',
        })
        setEditingIncomeId(null)
      },
      t('message.incomeUpdated'),
    )
  }

  async function handleIncomeDelete(id: string) {
    await runManagedAction(
      `income-delete:${id}`,
      async () => {
        await deleteIncome(id)
        if (editingIncomeId === id) {
          setEditingIncomeId(null)
        }
      },
      t('message.incomeDeleted'),
    )
  }

  async function handleObligationCreate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const formData = new FormData(event.currentTarget)
    const title = readText(formData, 'title')
    const amount = readNumber(formData, 'amount')
    const dayOfMonth = readNumber(formData, 'dayOfMonth')
    const type = readText(formData, 'type') as Obligation['type']
    const interestRate = readOptionalNumber(formData, 'interestRate')
    const remainingBalance = readOptionalNumber(formData, 'remainingBalance')

    if (!title || !hasPositiveAmount(amount) || !hasValidDayOfMonth(dayOfMonth)) {
      setNotice(t('message.monthlyObligationRequired'))
      return false
    }

    return runManagedAction(
      'monthly-obligation-create',
      async () => {
        await addObligation({
          title,
          amount,
          dayOfMonth,
          dueDate: undefined,
          type,
          priority: 'normal',
          recurrence: 'monthly',
          interestRate: isDebtType(type) && Number.isFinite(interestRate) ? interestRate : undefined,
          remainingBalance:
            isDebtType(type) && Number.isFinite(remainingBalance) ? remainingBalance : undefined,
        })
        event.currentTarget.reset()
      },
      t('message.obligationSaved'),
    )
  }

  async function handleObligationUpdate(event: FormEvent<HTMLFormElement>, obligationId: string) {
    event.preventDefault()
    const current = monthlyObligations.find((obligation) => obligation.id === obligationId)

    if (!current) {
      return false
    }

    const formData = new FormData(event.currentTarget)
    const title = readText(formData, 'title')
    const amount = readNumber(formData, 'amount')
    const dayOfMonth = readNumber(formData, 'dayOfMonth')
    const type = readText(formData, 'type') as Obligation['type']
    const interestRate = readOptionalNumber(formData, 'interestRate')
    const remainingBalance = readOptionalNumber(formData, 'remainingBalance')

    if (!title || !hasPositiveAmount(amount) || !hasValidDayOfMonth(dayOfMonth)) {
      setNotice(t('message.monthlyObligationRequired'))
      return false
    }

    return runManagedAction(
      `monthly-obligation-update:${obligationId}`,
      async () => {
        await updateObligation({
          id: obligationId,
          title,
          amount,
          dayOfMonth,
          dueDate: undefined,
          type,
          priority: current.priority,
          recurrence: 'monthly',
          interestRate: isDebtType(type) && Number.isFinite(interestRate) ? interestRate : undefined,
          remainingBalance:
            isDebtType(type) && Number.isFinite(remainingBalance) ? remainingBalance : undefined,
        })
        setEditingObligationId(null)
      },
      t('message.obligationUpdated'),
    )
  }

  async function handleObligationDelete(id: string) {
    await runManagedAction(
      `obligation-delete:${id}`,
      async () => {
        await deleteObligation(id)
        if (editingObligationId === id) {
          setEditingObligationId(null)
        }
      },
      t('message.obligationDeleted'),
    )
  }

  async function handleBackupExport() {
    await runManagedAction(
      'backup-export',
      async () => {
        const json = await exportBackupJson()
        setExportedJson(json)
      },
      t('message.backupExportReady'),
    )
  }

  async function handleBackupImport(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (!importJson.trim()) {
      setNotice(t('message.backupPasteRequired'))
      return false
    }

    return runManagedAction(
      'backup-import',
      async () => {
        await importBackupJson(importJson)
        setImportJson('')
        setExportedJson('')
      },
      t('message.backupImported'),
    )
  }

  return {
    actionErrorMessage: actionErrorMessage ? localizeMessage(actionErrorMessage) : null,
    currentBalance: snapshot?.currentBalance ?? 0,
    editingIncomeId,
    editingObligationId,
    exportedJson,
    handleAppSettingsSubmit,
    handleBackupExport,
    handleBackupImport,
    handleIncomeCreate,
    handleIncomeDelete,
    handleIncomeUpdate,
    handleObligationCreate,
    handleObligationDelete,
    handleObligationUpdate,
    importJson,
    legacyIncomes,
    legacyObligations,
    monthlyIncomeTemplates,
    monthlyObligations,
    notice,
    pendingAction,
    setEditingIncomeId,
    setEditingObligationId,
    setImportJson,
    settings,
  }
}
