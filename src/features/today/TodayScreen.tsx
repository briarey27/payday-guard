import { AffordabilityForm } from '@/features/today/components/AffordabilityForm'
import { AttentionCard } from '@/features/today/components/AttentionCard'
import { CheckInForm } from '@/features/today/components/CheckInForm'
import { MonthlyShortfallAlert } from '@/features/today/components/MonthlyShortfallAlert'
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
      <Screen>
        <TodaySetupForm
          actionErrorMessage={controller.actionErrorMessage}
          i18n={controller.i18n}
          isSaving={controller.isSaving}
          notice={controller.notice}
          setupForm={controller.setupForm}
        />
      </Screen>
    )
  }

  const hasAlerts = (
    controller.snapshot.dangerReasons.length > 0 ||
    controller.snapshot.warningReasons.length > 0 ||
    controller.snapshot.recurringMonthly.shortfall > 0 ||
    controller.snapshot.overduePlannedOutflows.length > 0 ||
    Boolean(controller.notice || controller.actionErrorMessage)
  )

  return (
    <Screen contentClassName={styles.todayLayout}>
      <TodayHero i18n={controller.i18n} snapshot={controller.snapshot} />
      <aside className={[styles.todayAlerts, !hasAlerts ? styles.todayAlertsIdle : ''].filter(Boolean).join(' ')}>
        <AttentionCard i18n={controller.i18n} snapshot={controller.snapshot} />
        <MonthlyShortfallAlert i18n={controller.i18n} summary={controller.snapshot.recurringMonthly} />
        <OverdueOutflowsCard
          i18n={controller.i18n}
          reschedule={controller.reschedule}
          snapshot={controller.snapshot}
          today={controller.today}
        />
        <TodayFeedback
          actionErrorMessage={controller.actionErrorMessage}
          i18n={controller.i18n}
          notice={controller.notice}
        />
      </aside>
      <CheckInForm checkInForm={controller.checkInForm} i18n={controller.i18n} isSaving={controller.isSaving} />
      <AffordabilityForm
        affordabilityResult={controller.affordabilityResult}
        i18n={controller.i18n}
        isCheckingAffordability={controller.isCheckingAffordability}
        purchaseForm={controller.purchaseForm}
      />
      <QuickCashMovement
        cashMovementForm={controller.cashMovementForm}
        i18n={controller.i18n}
        isSaving={controller.isSaving}
      />
      <UpcomingCheckpointsCard
        i18n={controller.i18n}
        isSaving={controller.isSaving}
        upcomingCheckpointActions={controller.upcomingCheckpointActions}
        upcomingCheckpoints={controller.upcomingCheckpoints}
      />
    </Screen>
  )
}
