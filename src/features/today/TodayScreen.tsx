import { AffordabilityForm } from '@/features/today/components/AffordabilityForm'
import { CheckInForm } from '@/features/today/components/CheckInForm'
import { DetailedExpenseForm } from '@/features/today/components/DetailedExpenseForm'
import { QuickCashMovement } from '@/features/today/components/QuickCashMovement'
import { OverdueOutflowsCard } from '@/features/today/components/OverdueOutflowsCard'
import { TodayFeedback } from '@/features/today/components/TodayFeedback'
import { TodayHero } from '@/features/today/components/TodayHero'
import { TodaySetupForm } from '@/features/today/components/TodaySetupForm'
import { UpcomingCheckpointsCard } from '@/features/today/components/UpcomingCheckpointsCard'
import { useTodayScreenController } from '@/features/today/hooks/useTodayScreenController'
import { Notice } from '@/shared/ui/Notice'
import { Screen } from '@/shared/ui/Screen'
import { Card } from '@/shared/ui/Surface'
import { Typography } from '@/shared/ui/Typography'

import styles from './TodayScreen.module.css'

export function TodayScreen() {
  const controller = useTodayScreenController()
  const { localizeMessage, t } = controller.i18n

  if (controller.appStatus === 'loading' || controller.appStatus === 'idle') {
    return <Card><Typography>{t('common.loadingLocalData')}</Typography></Card>
  }

  if (controller.appStatus === 'error') {
    return (
      <Notice role="alert" tone="danger">
        <Typography tone="danger">
          {controller.errorMessage ? localizeMessage(controller.errorMessage) : t('status.loadError')}
        </Typography>
      </Notice>
    )
  }

  if (!controller.settings || !controller.snapshot) {
    return <Card><Typography>{t('common.loadingLocalData')}</Typography></Card>
  }

  if (controller.snapshot.setupIncomplete) {
    return (
      <Screen contentClassName={styles.setupLayout}>
        <TodayFeedback dismissNotice={controller.dismissNotice} notice={controller.notice} />
        <TodaySetupForm
          i18n={controller.i18n}
          isSaving={controller.isSaving}
          setupForm={controller.setupForm}
        />
      </Screen>
    )
  }

  const hasAlerts = controller.snapshot.overduePlannedOutflows.length > 0

  return (
    <Screen contentClassName={styles.todayLayout}>
      <TodayHero
        calculationMode={controller.calculationMode}
        i18n={controller.i18n}
        planIssue={controller.planIssue}
        snapshot={controller.snapshot}
      />
      <TodayFeedback dismissNotice={controller.dismissNotice} notice={controller.notice} />
      {hasAlerts ? (
        <aside className={styles.todayAlerts}>
          <OverdueOutflowsCard
            i18n={controller.i18n}
            reschedule={controller.reschedule}
            snapshot={controller.snapshot}
            today={controller.today}
          />
        </aside>
      ) : null}
      {controller.calculationMode === 'detailed' ? (
        <>
          <DetailedExpenseForm
            expenseForm={controller.detailedExpenseForm}
            i18n={controller.i18n}
            isSaving={controller.isSaving}
          />
          <AffordabilityForm
            affordabilityResult={controller.affordabilityResult}
            i18n={controller.i18n}
            isCheckingAffordability={controller.isCheckingAffordability}
            purchaseForm={controller.purchaseForm}
          />
        </>
      ) : (
        <div className={styles.compactActions}>
          <CheckInForm checkInForm={controller.checkInForm} i18n={controller.i18n} isSaving={controller.isSaving} />
          <AffordabilityForm
            affordabilityResult={controller.affordabilityResult}
            i18n={controller.i18n}
            isCheckingAffordability={controller.isCheckingAffordability}
            purchaseForm={controller.purchaseForm}
          />
        </div>
      )}
      <QuickCashMovement
        cashMovementForm={controller.cashMovementForm}
        i18n={controller.i18n}
        isSaving={controller.isSaving}
      />
      <UpcomingCheckpointsCard
        i18n={controller.i18n}
        upcomingCheckpointActions={controller.upcomingCheckpointActions}
        upcomingCheckpoints={controller.upcomingCheckpoints}
      />
    </Screen>
  )
}
