import type { FormEvent, ReactNode } from 'react'
import { useEffect, useRef, useState } from 'react'

import { Link } from 'react-router-dom'

import type { IncomeEvent, Obligation } from '@/domain/types'
import { useSettingsScreenController } from '@/features/settings/hooks/useSettingsScreenController'
import { getLanguageOptions, getObligationTypeOptions } from '@/features/settings/options'
import { useI18n } from '@/shared/i18n/useI18n'
import { formatDateForDisplay } from '@/shared/lib/date'
import { formatAmount } from '@/shared/lib/format'
import { Screen } from '@/shared/ui/Screen'

function CloseIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24">
      <path
        d="M6.97 5.91a.75.75 0 0 1 1.06 0L12 9.879l3.97-3.97a.75.75 0 1 1 1.06 1.061L13.061 10.94l3.97 3.97a.75.75 0 0 1-1.061 1.06L12 12l-3.97 3.97a.75.75 0 0 1-1.06-1.061l3.969-3.97-3.97-3.97a.75.75 0 0 1 0-1.06Z"
        fill="currentColor"
      />
    </svg>
  )
}

function EditIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24">
      <path
        d="M15.12 5.56a2.25 2.25 0 0 1 3.182 3.182L9.35 17.694a2.25 2.25 0 0 1-1.06.593l-3.007.752a.75.75 0 0 1-.91-.91l.752-3.006a2.25 2.25 0 0 1 .592-1.06l8.404-8.404Zm2.122 1.06a.75.75 0 0 0-1.06 0l-1.18 1.18 2.121 2.122 1.18-1.18a.75.75 0 1 0-1.06-1.06ZM15.944 10.98l-2.12-2.121-7.047 7.046a.75.75 0 0 0-.197.355l-.41 1.641 1.642-.41a.75.75 0 0 0 .354-.197l7.778-7.778Z"
        fill="currentColor"
      />
    </svg>
  )
}

function AddIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24">
      <path
        d="M12 4.75a.75.75 0 0 1 .75.75v5.75h5.75a.75.75 0 0 1 0 1.5h-5.75v5.75a.75.75 0 0 1-1.5 0v-5.75H5.5a.75.75 0 0 1 0-1.5h5.75V5.5a.75.75 0 0 1 .75-.75Z"
        fill="currentColor"
      />
    </svg>
  )
}

function isDebtType(type: Obligation['type']) {
  return type === 'loan' || type === 'credit_card'
}

function IconButton({
  ariaLabel,
  className,
  onClick,
}: {
  ariaLabel: string
  className?: string
  onClick: () => void
}) {
  return (
    <button
      aria-label={ariaLabel}
      className={className ? `icon-button ${className}` : 'icon-button'}
      onClick={onClick}
      type="button"
    >
      <EditIcon />
    </button>
  )
}

function AddEntryButton({
  ariaLabel,
  active,
  onClick,
}: {
  ariaLabel: string
  active: boolean
  onClick: () => void
}) {
  return (
    <button
      aria-label={ariaLabel}
      className={active ? 'add-entry-button add-entry-button--active' : 'add-entry-button'}
      onClick={onClick}
      type="button"
    >
      <AddIcon />
    </button>
  )
}

function SettingsSheet({
  children,
  onClose,
  title,
}: {
  children: ReactNode
  onClose: () => void
  title: string
}) {
  const { t } = useI18n()

  return (
    <div className="sheet-backdrop" onClick={onClose} role="presentation">
      <section
        aria-label={title}
        className="bottom-sheet settings-bottom-sheet"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="bottom-sheet__handle" />
        <div className="bottom-sheet__header">
          <h3>{title}</h3>
          <button aria-label={t('common.cancel')} className="sheet-close" onClick={onClose} type="button">
            <CloseIcon />
          </button>
        </div>
        {children}
      </section>
    </div>
  )
}

function FormNotice({
  actionErrorMessage,
  notice,
}: {
  actionErrorMessage: string | null
  notice: string | null
}) {
  if (!actionErrorMessage && !notice) {
    return null
  }

  return (
    <article className="card">
      {actionErrorMessage ? <p className="form-message form-message--error">{actionErrorMessage}</p> : null}
      {notice ? <p className="form-message">{notice}</p> : null}
    </article>
  )
}

function AppSettingsCard({
  currentBalance,
  exportedJson,
  handleAppSettingsSubmit,
  handleBackupExport,
  handleBackupImport,
  importJson,
  pendingAction,
  setImportJson,
  locale,
  theme,
}: {
  currentBalance: number
  exportedJson: string
  handleAppSettingsSubmit: (event: FormEvent<HTMLFormElement>) => Promise<boolean | undefined>
  handleBackupExport: () => Promise<void>
  handleBackupImport: (event: FormEvent<HTMLFormElement>) => Promise<boolean | undefined>
  importJson: string
  pendingAction: string | null
  setImportJson: (value: string) => void
  locale: string
  theme: 'light' | 'dark'
}) {
  const { t } = useI18n()
  const languageOptions = getLanguageOptions(t)
  const [isImportOpen, setIsImportOpen] = useState(false)

  return (
    <article className="card" id="app-settings">
      <p className="eyebrow">{t('settings.simple.appEyebrow')}</p>
      <h3>{t('settings.simple.appTitle')}</h3>

      <form className="inline-form" onSubmit={(event) => void handleAppSettingsSubmit(event)}>
        <label className="field field--full">
          <span>{t('fields.currentBalance')}</span>
          <input defaultValue={String(currentBalance)} name="currentBalance" step="0.01" type="number" />
        </label>
        <input defaultValue={String(currentBalance)} name="baselineCurrentBalance" type="hidden" />
        <label className="field">
          <span>{t('language.label')}</span>
          <select defaultValue={locale} name="locale">
            {languageOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </label>
        <div className="field">
          <span>{t('settings.theme.label')}</span>
          <div aria-label={t('settings.theme.label')} className="theme-toggle" role="radiogroup">
            <label className={theme === 'light' ? 'theme-toggle__option theme-toggle__option--active' : 'theme-toggle__option'}>
              <input defaultChecked={theme === 'light'} name="theme" type="radio" value="light" />
              <span>{t('settings.theme.light')}</span>
            </label>
            <label className={theme === 'dark' ? 'theme-toggle__option theme-toggle__option--active' : 'theme-toggle__option'}>
              <input defaultChecked={theme === 'dark'} name="theme" type="radio" value="dark" />
              <span>{t('settings.theme.dark')}</span>
            </label>
          </div>
        </div>
        <div className="form-actions">
          <button className="action-button" disabled={pendingAction === 'settings-app'} type="submit">
            {pendingAction === 'settings-app' ? t('common.saving') : t('common.save')}
          </button>
        </div>
      </form>

      <div className="settings-backup-stack">
        <div className="settings-inline-actions">
          <button className="action-button action-button--secondary" onClick={() => void handleBackupExport()} type="button">
            {t('settings.backup.export')}
          </button>
          <button
            className="ghost-button"
            onClick={() => setIsImportOpen((current) => !current)}
            type="button"
          >
            {t('settings.backup.import')}
          </button>
        </div>

        {exportedJson ? (
          <label className="field">
            <span>{t('settings.backup.exportedJson')}</span>
            <textarea className="code-textarea" readOnly value={exportedJson} />
          </label>
        ) : null}

        {isImportOpen ? (
          <form
            className="settings-backup-form settings-editor-sheet"
            onSubmit={async (event) => {
              const saved = await handleBackupImport(event)
              if (saved) {
                setIsImportOpen(false)
              }
            }}
          >
            <label className="field">
              <span>{t('settings.backup.pasteJson')}</span>
              <textarea
                className="code-textarea"
                onChange={(event) => setImportJson(event.target.value)}
                placeholder={t('settings.backup.placeholder')}
                value={importJson}
              />
            </label>
            <div className="form-actions">
              <button className="action-button" disabled={pendingAction === 'backup-import'} type="submit">
                {pendingAction === 'backup-import' ? t('common.importing') : t('settings.backup.import')}
              </button>
              <button className="ghost-button" onClick={() => setIsImportOpen(false)} type="button">
                {t('common.cancel')}
              </button>
            </div>
          </form>
        ) : null}
      </div>
    </article>
  )
}

function MonthlyIncomeCard({
  editingIncomeId,
  handleIncomeCreate,
  handleIncomeDelete,
  handleIncomeUpdate,
  incomes,
  pendingAction,
  setEditingIncomeId,
}: {
  editingIncomeId: string | null
  handleIncomeCreate: (event: FormEvent<HTMLFormElement>) => Promise<boolean | undefined>
  handleIncomeDelete: (id: string) => Promise<void>
  handleIncomeUpdate: (event: FormEvent<HTMLFormElement>, incomeId: string) => Promise<boolean | undefined>
  incomes: IncomeEvent[]
  pendingAction: string | null
  setEditingIncomeId: (id: string | null) => void
}) {
  const { t } = useI18n()
  const [isCreating, setIsCreating] = useState(false)
  const previousIncomeCountRef = useRef(incomes.length)

  useEffect(() => {
    if (isCreating && incomes.length > previousIncomeCountRef.current) {
      setIsCreating(false)
    }

    previousIncomeCountRef.current = incomes.length
  }, [isCreating, incomes.length])

  return (
    <article className="card" id="plans">
      <p className="eyebrow">{t('settings.simple.incomeEyebrow')}</p>
      <h3>{t('settings.simple.incomeTitle')}</h3>

      {incomes.length === 0 ? (
        <p>{t('settings.simple.incomeEmpty')}</p>
      ) : (
        <div className="settings-template-list">
          {incomes.map((income) =>
            editingIncomeId === income.id ? (
              <IncomeEditor
                income={income}
                key={income.id}
                onCancel={() => setEditingIncomeId(null)}
                onDelete={handleIncomeDelete}
                onSubmit={handleIncomeUpdate}
                pendingAction={pendingAction}
              />
            ) : (
              <article className="entry-card entry-card--compact" key={income.id}>
                <div className="entry-card__header">
                  <div>
                    <strong>{income.title}</strong>
                    <p className="muted-copy">
                      {t('settings.simple.dayOfMonth', { day: income.dayOfMonth ?? '-' })}
                    </p>
                  </div>
                  <div className="settings-entry-side">
                    <strong>{formatAmount(income.amount)}</strong>
                    <IconButton ariaLabel={t('common.edit')} onClick={() => setEditingIncomeId(income.id)} />
                  </div>
                </div>
              </article>
            ),
          )}
        </div>
      )}

      <div className="settings-add-row">
        <AddEntryButton
          active={isCreating}
          ariaLabel={t('settings.simple.incomeTitle')}
          onClick={() => setIsCreating((current) => !current)}
        />
      </div>

      {isCreating ? (
        <SettingsSheet onClose={() => setIsCreating(false)} title={t('settings.simple.incomeCreateTitle')}>
          <form
            className="settings-sheet-form"
            onSubmit={async (event) => {
              try {
                const saved = await handleIncomeCreate(event)
                if (saved !== false) {
                  setIsCreating(false)
                }
              } catch {
                return
              }
            }}
          >
            <label className="field field--full settings-sheet-field">
              <span>{t('fields.title')}</span>
              <input defaultValue={t('default.incomeTitle')} name="title" type="text" />
            </label>
            <label className="field settings-sheet-field">
              <span>{t('form.amount')}</span>
              <input defaultValue="0" min="0.01" name="amount" step="0.01" type="number" />
            </label>
            <label className="field settings-sheet-field">
              <span>{t('fields.dayOfMonth')}</span>
              <input defaultValue="1" max="31" min="1" name="dayOfMonth" step="1" type="number" />
            </label>
            <div className="form-actions settings-sheet-actions">
              <button className="action-button settings-sheet-submit" disabled={pendingAction === 'monthly-income-create'} type="submit">
                {pendingAction === 'monthly-income-create' ? t('common.saving') : t('common.save')}
              </button>
            </div>
          </form>
        </SettingsSheet>
      ) : null}
    </article>
  )
}

function IncomeEditor({
  income,
  onCancel,
  onDelete,
  onSubmit,
  pendingAction,
}: {
  income: IncomeEvent
  onCancel: () => void
  onDelete: (id: string) => Promise<void>
  onSubmit: (event: FormEvent<HTMLFormElement>, incomeId: string) => Promise<boolean | undefined>
  pendingAction: string | null
}) {
  const { t } = useI18n()

  return (
    <SettingsSheet onClose={onCancel} title={t('settings.simple.incomeEditTitle')}>
      <form className="settings-sheet-form" onSubmit={(event) => void onSubmit(event, income.id)}>
        <label className="field field--full settings-sheet-field">
          <span>{t('fields.title')}</span>
          <input defaultValue={income.title} name="title" type="text" />
        </label>
        <label className="field settings-sheet-field">
          <span>{t('form.amount')}</span>
          <input defaultValue={income.amount} min="0.01" name="amount" step="0.01" type="number" />
        </label>
        <label className="field settings-sheet-field">
          <span>{t('fields.dayOfMonth')}</span>
          <input defaultValue={income.dayOfMonth} max="31" min="1" name="dayOfMonth" step="1" type="number" />
        </label>
        <div className="form-actions settings-sheet-actions">
          <button className="action-button settings-sheet-submit" disabled={pendingAction === `monthly-income-update:${income.id}`} type="submit">
            {pendingAction === `monthly-income-update:${income.id}` ? t('common.saving') : t('common.save')}
          </button>
          <button
            className="action-button action-button--danger settings-sheet-submit"
            disabled={pendingAction === `income-delete:${income.id}`}
            onClick={() => void onDelete(income.id)}
            type="button"
          >
            {t('common.delete')}
          </button>
        </div>
      </form>
    </SettingsSheet>
  )
}

function MonthlyObligationCard({
  editingObligationId,
  handleObligationCreate,
  handleObligationDelete,
  handleObligationUpdate,
  obligations,
  pendingAction,
  setEditingObligationId,
}: {
  editingObligationId: string | null
  handleObligationCreate: (event: FormEvent<HTMLFormElement>) => Promise<boolean | undefined>
  handleObligationDelete: (id: string) => Promise<void>
  handleObligationUpdate: (event: FormEvent<HTMLFormElement>, obligationId: string) => Promise<boolean | undefined>
  obligations: Obligation[]
  pendingAction: string | null
  setEditingObligationId: (id: string | null) => void
}) {
  const { t } = useI18n()
  const obligationTypeOptions = getObligationTypeOptions(t)
  const [createType, setCreateType] = useState<Obligation['type']>('rent')
  const [isCreating, setIsCreating] = useState(false)
  const previousObligationCountRef = useRef(obligations.length)

  useEffect(() => {
    if (isCreating && obligations.length > previousObligationCountRef.current) {
      setIsCreating(false)
    }

    previousObligationCountRef.current = obligations.length
  }, [isCreating, obligations.length])

  return (
    <article className="card">
      <p className="eyebrow">{t('settings.simple.obligationEyebrow')}</p>
      <h3>{t('settings.simple.obligationTitle')}</h3>

      {obligations.length === 0 ? (
        <p>{t('settings.simple.obligationEmpty')}</p>
      ) : (
        <div className="settings-template-list">
          {obligations.map((obligation) =>
            editingObligationId === obligation.id ? (
              <ObligationEditor
                key={obligation.id}
                obligation={obligation}
                onCancel={() => setEditingObligationId(null)}
                onDelete={handleObligationDelete}
                onSubmit={handleObligationUpdate}
                pendingAction={pendingAction}
              />
            ) : (
              <article className="entry-card entry-card--compact" key={obligation.id}>
                <div className="entry-card__header">
                  <div>
                    <strong>{obligation.title}</strong>
                    <p className="muted-copy">
                      {t('settings.simple.dayOfMonth', { day: obligation.dayOfMonth ?? '-' })} · {t(`enum.obligationType.${obligation.type}`)}
                    </p>
                    {isDebtType(obligation.type) && (obligation.interestRate || obligation.remainingBalance) ? (
                      <p className="muted-copy">
                        {obligation.interestRate ? `${t('fields.interestRate')}: ${obligation.interestRate}%` : null}
                        {obligation.interestRate && obligation.remainingBalance ? ' · ' : null}
                        {obligation.remainingBalance ? `${t('fields.remainingBalance')}: ${formatAmount(obligation.remainingBalance)}` : null}
                      </p>
                    ) : null}
                  </div>
                  <div className="settings-entry-side">
                    <strong>{formatAmount(obligation.amount)}</strong>
                    <IconButton ariaLabel={t('common.edit')} onClick={() => setEditingObligationId(obligation.id)} />
                  </div>
                </div>
              </article>
            ),
          )}
        </div>
      )}

      <div className="settings-add-row">
        <AddEntryButton
          active={isCreating}
          ariaLabel={t('settings.simple.obligationTitle')}
          onClick={() => setIsCreating((current) => !current)}
        />
      </div>

      {isCreating ? (
        <SettingsSheet onClose={() => setIsCreating(false)} title={t('settings.simple.obligationCreateTitle')}>
          <form
            className="settings-sheet-form"
            onSubmit={async (event) => {
              try {
                const saved = await handleObligationCreate(event)
                if (saved !== false) {
                  setIsCreating(false)
                }
              } catch {
                return
              }
            }}
          >
            <label className="field field--full settings-sheet-field">
              <span>{t('fields.title')}</span>
              <input defaultValue={t('default.obligationTitle')} name="title" type="text" />
            </label>
            <label className="field settings-sheet-field">
              <span>{t('form.amount')}</span>
              <input defaultValue="0" min="0.01" name="amount" step="0.01" type="number" />
            </label>
            <label className="field settings-sheet-field">
              <span>{t('fields.dayOfMonth')}</span>
              <input defaultValue="1" max="31" min="1" name="dayOfMonth" step="1" type="number" />
            </label>
            <label className="field settings-sheet-field">
              <span>{t('fields.type')}</span>
              <select name="type" onChange={(event) => setCreateType(event.target.value as Obligation['type'])} value={createType}>
                {obligationTypeOptions.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </label>
            {isDebtType(createType) ? (
              <>
                <label className="field settings-sheet-field">
                  <span>{t('fields.interestRate')}</span>
                  <input defaultValue="" min="0" name="interestRate" step="0.01" type="number" />
                </label>
                <label className="field settings-sheet-field">
                  <span>{t('fields.remainingBalance')}</span>
                  <input defaultValue="" min="0" name="remainingBalance" step="0.01" type="number" />
                </label>
              </>
            ) : null}
            <div className="form-actions settings-sheet-actions">
              <button className="action-button settings-sheet-submit" disabled={pendingAction === 'monthly-obligation-create'} type="submit">
                {pendingAction === 'monthly-obligation-create' ? t('common.saving') : t('common.save')}
              </button>
            </div>
          </form>
        </SettingsSheet>
      ) : null}
    </article>
  )
}

function ObligationEditor({
  obligation,
  onCancel,
  onDelete,
  onSubmit,
  pendingAction,
}: {
  obligation: Obligation
  onCancel: () => void
  onDelete: (id: string) => Promise<void>
  onSubmit: (event: FormEvent<HTMLFormElement>, obligationId: string) => Promise<boolean | undefined>
  pendingAction: string | null
}) {
  const { t } = useI18n()
  const obligationTypeOptions = getObligationTypeOptions(t)
  const [type, setType] = useState<Obligation['type']>(obligation.type)

  return (
    <SettingsSheet onClose={onCancel} title={t('settings.simple.obligationEditTitle')}>
      <form className="settings-sheet-form" onSubmit={(event) => void onSubmit(event, obligation.id)}>
        <label className="field field--full settings-sheet-field">
          <span>{t('fields.title')}</span>
          <input defaultValue={obligation.title} name="title" type="text" />
        </label>
        <label className="field settings-sheet-field">
          <span>{t('form.amount')}</span>
          <input defaultValue={obligation.amount} min="0.01" name="amount" step="0.01" type="number" />
        </label>
        <label className="field settings-sheet-field">
          <span>{t('fields.dayOfMonth')}</span>
          <input defaultValue={obligation.dayOfMonth} max="31" min="1" name="dayOfMonth" step="1" type="number" />
        </label>
        <label className="field settings-sheet-field">
          <span>{t('fields.type')}</span>
          <select name="type" onChange={(event) => setType(event.target.value as Obligation['type'])} value={type}>
            {obligationTypeOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </label>
        {isDebtType(type) ? (
          <>
            <label className="field settings-sheet-field">
              <span>{t('fields.interestRate')}</span>
              <input defaultValue={obligation.interestRate ?? ''} min="0" name="interestRate" step="0.01" type="number" />
            </label>
            <label className="field settings-sheet-field">
              <span>{t('fields.remainingBalance')}</span>
              <input defaultValue={obligation.remainingBalance ?? ''} min="0" name="remainingBalance" step="0.01" type="number" />
            </label>
          </>
        ) : null}
        <div className="form-actions settings-sheet-actions">
          <button className="action-button settings-sheet-submit" disabled={pendingAction === `monthly-obligation-update:${obligation.id}`} type="submit">
            {pendingAction === `monthly-obligation-update:${obligation.id}` ? t('common.saving') : t('common.save')}
          </button>
          <button
            className="action-button action-button--danger settings-sheet-submit"
            disabled={pendingAction === `obligation-delete:${obligation.id}`}
            onClick={() => void onDelete(obligation.id)}
            type="button"
          >
            {t('common.delete')}
          </button>
        </div>
      </form>
    </SettingsSheet>
  )
}

function LegacyEntriesCard({
  incomes,
  obligations,
}: {
  incomes: IncomeEvent[]
  obligations: Obligation[]
}) {
  const { t } = useI18n()

  if (incomes.length === 0 && obligations.length === 0) {
    return null
  }

  return (
    <article className="card">
      <p className="eyebrow">{t('settings.simple.legacyEyebrow')}</p>
      <h3>{t('settings.simple.legacyTitle')}</h3>
      <p>{t('settings.simple.legacyCopy')}</p>

      {incomes.length > 0 ? (
        <div className="settings-legacy-block">
          <h4>{t('settings.simple.legacyIncomes')}</h4>
          <ul className="list">
            {incomes.map((income) => (
              <li className="list__item list__item--stacked" key={income.id}>
                <span>
                  <strong>{income.title}</strong>
                </span>
                <span>
                  {income.date ? formatDateForDisplay(income.date) : t('common.noneYet')} · {formatAmount(income.amount)}
                </span>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {obligations.length > 0 ? (
        <div className="settings-legacy-block">
          <h4>{t('settings.simple.legacyObligations')}</h4>
          <ul className="list">
            {obligations.map((obligation) => (
              <li className="list__item list__item--stacked" key={obligation.id}>
                <span>
                  <strong>{obligation.title}</strong>
                </span>
                <span>
                  {obligation.dueDate ? formatDateForDisplay(obligation.dueDate) : t('common.noneYet')} · {formatAmount(obligation.amount)}
                </span>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </article>
  )
}

export function SettingsScreen({ mode = 'app' }: { mode?: 'app' | 'plans' }) {
  const controller = useSettingsScreenController()
  const { t } = useI18n()

  if (controller.settings === null) {
    return (
      <Screen subtitle={t('screen.settings.subtitle')} title={t('screen.settings.title')} aside={null}>
        <article className="card">
          <p>{t('status.settingsLoading')}</p>
        </article>
      </Screen>
    )
  }

  return (
    <Screen
      subtitle={mode === 'plans' ? t('screen.plans.subtitle') : t('screen.settings.subtitle')}
      title={mode === 'plans' ? t('screen.plans.title') : t('screen.settings.title')}
      aside={
        <Link aria-label={t('common.cancel')} className="screen-close-link" to="/">
          <CloseIcon />
        </Link>
      }
    >
      <FormNotice actionErrorMessage={controller.actionErrorMessage} notice={controller.notice} />

      {mode === 'app' ? (
        <AppSettingsCard
          currentBalance={controller.currentBalance}
          exportedJson={controller.exportedJson}
          handleAppSettingsSubmit={controller.handleAppSettingsSubmit}
          handleBackupExport={controller.handleBackupExport}
          handleBackupImport={controller.handleBackupImport}
          importJson={controller.importJson}
          locale={controller.settings.locale}
          pendingAction={controller.pendingAction}
          setImportJson={controller.setImportJson}
          theme={controller.settings.theme}
        />
      ) : (
        <>
          <div className="settings-simple-grid">
            <MonthlyIncomeCard
              editingIncomeId={controller.editingIncomeId}
              handleIncomeCreate={controller.handleIncomeCreate}
              handleIncomeDelete={controller.handleIncomeDelete}
              handleIncomeUpdate={controller.handleIncomeUpdate}
              incomes={controller.monthlyIncomeTemplates}
              pendingAction={controller.pendingAction}
              setEditingIncomeId={controller.setEditingIncomeId}
            />
          </div>

          <MonthlyObligationCard
            editingObligationId={controller.editingObligationId}
            handleObligationCreate={controller.handleObligationCreate}
            handleObligationDelete={controller.handleObligationDelete}
            handleObligationUpdate={controller.handleObligationUpdate}
            obligations={controller.monthlyObligations}
            pendingAction={controller.pendingAction}
            setEditingObligationId={controller.setEditingObligationId}
          />

          <LegacyEntriesCard incomes={controller.legacyIncomes} obligations={controller.legacyObligations} />
        </>
      )}
    </Screen>
  )
}
