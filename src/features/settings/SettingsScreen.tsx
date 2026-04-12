import { Screen } from '@/shared/ui/Screen'
import { BackupCard } from '@/features/settings/components/BackupCard'
import { CategoryCreateCard } from '@/features/settings/components/CategoryCreateCard'
import { CategoryManagerCard } from '@/features/settings/components/CategoryManagerCard'
import { ExpenseManagerCard } from '@/features/settings/components/ExpenseManagerCard'
import { IncomeCreateCard } from '@/features/settings/components/IncomeCreateCard'
import { IncomeManagerCard } from '@/features/settings/components/IncomeManagerCard'
import { ObligationCreateCard } from '@/features/settings/components/ObligationCreateCard'
import { ObligationManagerCard } from '@/features/settings/components/ObligationManagerCard'
import { RuleSettingsCard } from '@/features/settings/components/RuleSettingsCard'
import { SettingsOverviewCard } from '@/features/settings/components/SettingsOverviewCard'
import { useSettingsScreenController } from '@/features/settings/hooks/useSettingsScreenController'
import { useI18n } from '@/shared/i18n/useI18n'

export function SettingsScreen() {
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
    <Screen subtitle={t('screen.settings.subtitle')} title={t('screen.settings.title')} aside={null}>
      <SettingsOverviewCard
        actionErrorMessage={controller.actionErrorMessage}
        expensesCount={controller.expenses.length}
        incomesCount={controller.incomes.length}
        notice={controller.notice}
        obligationsCount={controller.obligations.length}
        settings={controller.settings}
      />

      <div className="settings-layout">
        <RuleSettingsCard
          onSubmit={controller.handleSettingsSubmit}
          pendingAction={controller.pendingAction}
          settings={controller.settings}
          settingsFormKey={controller.settingsFormKey}
        />
        <IncomeCreateCard
          defaultDate={controller.defaultDate}
          onSubmit={controller.handleIncomeCreate}
          pendingAction={controller.pendingAction}
        />
        <ObligationCreateCard
          defaultDate={controller.defaultDate}
          onSubmit={controller.handleObligationCreate}
          pendingAction={controller.pendingAction}
        />
        <CategoryCreateCard
          onSubmit={controller.handleCategoryCreate}
          pendingAction={controller.pendingAction}
        />
        <BackupCard
          exportedJson={controller.exportedJson}
          importJson={controller.importJson}
          onExport={controller.handleBackupExport}
          onImportJsonChange={controller.setImportJson}
          onImportSubmit={controller.handleBackupImport}
          pendingAction={controller.pendingAction}
        />
      </div>

      <div className="card-grid">
        <CategoryManagerCard
          categories={controller.sortedCategories}
          editingCategoryId={controller.editingCategoryId}
          onCancelEdit={() => controller.setEditingCategoryId(null)}
          onDelete={controller.handleCategoryDelete}
          onStartEdit={controller.setEditingCategoryId}
          onUpdateSubmit={controller.handleCategoryUpdate}
          pendingAction={controller.pendingAction}
        />
        <IncomeManagerCard
          currency={controller.settings.currency}
          editingIncomeId={controller.editingIncomeId}
          incomes={controller.recentIncomes}
          onCancelEdit={() => controller.setEditingIncomeId(null)}
          onDelete={controller.handleIncomeDelete}
          onStartEdit={controller.setEditingIncomeId}
          onUpdateSubmit={controller.handleIncomeUpdate}
          pendingAction={controller.pendingAction}
        />
        <ObligationManagerCard
          currency={controller.settings.currency}
          editingObligationId={controller.editingObligationId}
          obligations={controller.upcomingObligations}
          onCancelEdit={() => controller.setEditingObligationId(null)}
          onDelete={controller.handleObligationDelete}
          onStartEdit={controller.setEditingObligationId}
          onUpdateSubmit={controller.handleObligationUpdate}
          pendingAction={controller.pendingAction}
        />
      </div>

      <ExpenseManagerCard
        categories={controller.categories}
        categoryLookup={controller.categoryLookup}
        currency={controller.settings.currency}
        editingExpenseId={controller.editingExpenseId}
        expenses={controller.recentExpenses}
        onCancelEdit={() => controller.setEditingExpenseId(null)}
        onDelete={controller.handleExpenseDelete}
        onStartEdit={controller.setEditingExpenseId}
        onUpdateSubmit={controller.handleExpenseUpdate}
        pendingAction={controller.pendingAction}
      />
    </Screen>
  )
}
