import { TodayAffordabilityCard } from '@/features/today/components/TodayAffordabilityCard'
import { TodayAffordabilityForm } from '@/features/today/components/TodayAffordabilityForm'
import { TodayExpenseForm } from '@/features/today/components/TodayExpenseForm'
import { TodayIncomeForm } from '@/features/today/components/TodayIncomeForm'
import type { TodayQuickActionsViewModel } from '@/features/today/today-screen.types'
import { useI18n } from '@/shared/i18n/useI18n'

interface TodayQuickActionsCardProps {
  viewModel: TodayQuickActionsViewModel
}

function ActionIcon({ kind }: { kind: 'plus' | 'minus' }) {
  return <span className="quick-action-tile__icon">{kind === 'plus' ? '+' : '-'}</span>
}

export function TodayQuickActionsCard({ viewModel }: TodayQuickActionsCardProps) {
  const { t } = useI18n()

  function renderSheetBody() {
    if (viewModel.activePanel === 'expense') {
      return (
        <TodayExpenseForm
          categories={viewModel.expenseForm.categories}
          errorMessage={viewModel.expenseForm.errorMessage}
          isSavingExpense={viewModel.expenseForm.isSaving}
          onAmountChange={viewModel.expenseForm.onAmountChange}
          onCategoryChange={viewModel.expenseForm.onCategoryChange}
          onSubmit={viewModel.expenseForm.onSubmit}
          selectedCategoryId={viewModel.expenseForm.selectedCategoryId}
          value={viewModel.expenseForm.value}
        />
      )
    }

    if (viewModel.activePanel === 'income') {
      return (
        <TodayIncomeForm
          errorMessage={viewModel.incomeForm.errorMessage}
          isSavingIncome={viewModel.incomeForm.isSaving}
          onAmountChange={viewModel.incomeForm.onAmountChange}
          onSubmit={viewModel.incomeForm.onSubmit}
          value={viewModel.incomeForm.value}
        />
      )
    }

    if (viewModel.activePanel === 'affordability') {
      return (
        <>
          <TodayAffordabilityForm
            errorMessage={viewModel.affordabilityForm.errorMessage}
            isCheckingAffordability={viewModel.affordabilityForm.isChecking}
            onAmountChange={viewModel.affordabilityForm.onAmountChange}
            onSubmit={viewModel.affordabilityForm.onSubmit}
            value={viewModel.affordabilityForm.value}
          />
          {viewModel.affordabilityResult ? (
            <TodayAffordabilityCard affordabilityResult={viewModel.affordabilityResult} />
          ) : null}
        </>
      )
    }

    return null
  }

  function getSheetTitle() {
    if (viewModel.activePanel === 'expense') {
      return t('today.quickActions.addExpense')
    }

    if (viewModel.activePanel === 'income') {
      return t('today.quickActions.addIncome')
    }

    return t('today.quickActions.affordability')
  }

  return (
    <>
      <article className="card quick-actions-card">
        <div className="quick-action-pair">
          <button className="quick-action-tile" onClick={viewModel.onOpenIncomePanel} type="button">
            <ActionIcon kind="plus" />
            <span>{t('today.quickActions.addIncome')}</span>
          </button>
          <button className="quick-action-tile" onClick={viewModel.onOpenExpensePanel} type="button">
            <ActionIcon kind="minus" />
            <span>{t('today.quickActions.addExpense')}</span>
          </button>
        </div>
        <button className="action-button quick-afford-button" onClick={viewModel.onOpenAffordabilityPanel} type="button">
          {t('today.quickActions.affordability')}
        </button>
      </article>

      {viewModel.actionErrorMessage ? <p className="form-message form-message--error">{viewModel.actionErrorMessage}</p> : null}

      {viewModel.activePanel ? (
        <div className="sheet-backdrop" onClick={viewModel.onClosePanel} role="presentation">
          <section
            aria-label={getSheetTitle()}
            className="bottom-sheet"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="bottom-sheet__handle" />
            <div className="bottom-sheet__header">
              <h3>{getSheetTitle()}</h3>
              <button
                aria-label={t('common.cancel')}
                className="sheet-close"
                onClick={viewModel.onClosePanel}
                type="button"
              >
                x
              </button>
            </div>
            {renderSheetBody()}
          </section>
        </div>
      ) : null}
    </>
  )
}
