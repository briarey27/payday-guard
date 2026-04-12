import { TodayAffordabilityForm } from '@/features/today/components/TodayAffordabilityForm'
import { TodayExpenseForm } from '@/features/today/components/TodayExpenseForm'
import type { TodayQuickActionsViewModel } from '@/features/today/today-screen.types'
import { useI18n } from '@/shared/i18n/useI18n'

interface TodayQuickActionsCardProps {
  viewModel: TodayQuickActionsViewModel
}

export function TodayQuickActionsCard({ viewModel }: TodayQuickActionsCardProps) {
  const { t } = useI18n()

  return (
    <article className="card">
      <div className="section-heading">
        <div>
          <p className="eyebrow">{t('today.quickActions.eyebrow')}</p>
          <h3>{t('today.quickActions.title')}</h3>
        </div>
        <div className="action-row">
          <button className="action-button" onClick={viewModel.onOpenExpensePanel} type="button">
            {t('today.quickActions.addExpense')}
          </button>
          <button className="action-button action-button--secondary" onClick={viewModel.onOpenAffordabilityPanel} type="button">
            {t('today.quickActions.affordability')}
          </button>
        </div>
      </div>

      {viewModel.activePanel === 'expense' ? <TodayExpenseForm {...viewModel.expenseForm} isSavingExpense={viewModel.expenseForm.isSaving} /> : null}

      {viewModel.activePanel === 'affordability' ? (
        <TodayAffordabilityForm
          categories={viewModel.affordabilityForm.categories}
          errorMessage={viewModel.affordabilityForm.errorMessage}
          isCheckingAffordability={viewModel.affordabilityForm.isChecking}
          note={viewModel.affordabilityForm.note}
          onAmountChange={viewModel.affordabilityForm.onAmountChange}
          onCategoryChange={viewModel.affordabilityForm.onCategoryChange}
          onNoteChange={viewModel.affordabilityForm.onNoteChange}
          onSubmit={viewModel.affordabilityForm.onSubmit}
          resolvedCategoryId={viewModel.affordabilityForm.resolvedCategoryId}
          value={viewModel.affordabilityForm.value}
        />
      ) : null}

      {viewModel.actionErrorMessage ? <p className="form-message form-message--error">{viewModel.actionErrorMessage}</p> : null}
    </article>
  )
}
