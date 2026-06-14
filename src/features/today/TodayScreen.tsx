import { Link } from 'react-router-dom'

import { Screen } from '@/shared/ui/Screen'
import { AffordabilityForm } from '@/features/today/components/AffordabilityForm'
import { AttentionCard } from '@/features/today/components/AttentionCard'
import { BalanceCorrectionForm } from '@/features/today/components/BalanceCorrectionForm'
import { CheckInForm } from '@/features/today/components/CheckInForm'
import { CheckpointForm } from '@/features/today/components/CheckpointForm'
import { MonthlyShortfallAlert } from '@/features/today/components/MonthlyShortfallAlert'
import { OverdueOutflowsCard } from '@/features/today/components/OverdueOutflowsCard'
import { PlanningTargetCard } from '@/features/today/components/PlanningTargetCard'
import { TodayFeedback } from '@/features/today/components/TodayFeedback'
import { TodayHero } from '@/features/today/components/TodayHero'
import { TodaySetupForm } from '@/features/today/components/TodaySetupForm'
import { TodaySummaryCards } from '@/features/today/components/TodaySummaryCards'
import { UpcomingCheckpointsCard } from '@/features/today/components/UpcomingCheckpointsCard'
import { useTodayScreenController } from '@/features/today/hooks/useTodayScreenController'

export function TodayScreen() {
  const controller = useTodayScreenController()
  const { localizeMessage, t } = controller.i18n

  if (controller.appStatus === 'loading' || controller.appStatus === 'idle') {
    return <div className="card">{t('common.loadingLocalData')}</div>
  }

  if (controller.appStatus === 'error') {
    return <div className="card">{controller.errorMessage ? localizeMessage(controller.errorMessage) : t('status.loadError')}</div>
  }

  if (!controller.settings || !controller.snapshot) {
    return <div className="card">{t('common.loadingLocalData')}</div>
  }

  if (controller.snapshot.setupIncomplete) {
    return (
      <Screen title={t('screen.setup.title')} subtitle={t('screen.setup.subtitle')}>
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

  return (
    <Screen
      title={t('screen.today.title')}
      subtitle={t('screen.today.subtitle')}
      aside={<Link className="ghost-button" to="/forecast">{t('nav.forecast')}</Link>}
    >
      <TodayHero i18n={controller.i18n} snapshot={controller.snapshot} />
      <MonthlyShortfallAlert i18n={controller.i18n} summary={controller.snapshot.recurringMonthly} />
      <TodaySummaryCards i18n={controller.i18n} snapshot={controller.snapshot} />
      <PlanningTargetCard
        boundaryCheckpoint={controller.boundaryCheckpoint}
        i18n={controller.i18n}
        snapshot={controller.snapshot}
      />
      <AttentionCard i18n={controller.i18n} snapshot={controller.snapshot} />
      <OverdueOutflowsCard
        i18n={controller.i18n}
        reschedule={controller.reschedule}
        snapshot={controller.snapshot}
        today={controller.today}
      />
      <CheckInForm checkInForm={controller.checkInForm} i18n={controller.i18n} isSaving={controller.isSaving} />
      <BalanceCorrectionForm
        correctionForm={controller.correctionForm}
        i18n={controller.i18n}
        isSaving={controller.isSaving}
      />
      <AffordabilityForm
        affordabilityResult={controller.affordabilityResult}
        i18n={controller.i18n}
        isCheckingAffordability={controller.isCheckingAffordability}
        purchaseForm={controller.purchaseForm}
      />
      <CheckpointForm
        checkpointForm={controller.checkpointForm}
        i18n={controller.i18n}
        isSaving={controller.isSaving}
      />
      <UpcomingCheckpointsCard i18n={controller.i18n} upcomingCheckpoints={controller.upcomingCheckpoints} />
      <TodayFeedback
        actionErrorMessage={controller.actionErrorMessage}
        i18n={controller.i18n}
        notice={controller.notice}
      />
    </Screen>
  )
}
