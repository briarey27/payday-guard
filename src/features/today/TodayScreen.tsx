import { TodayAffordabilityCard } from '@/features/today/components/TodayAffordabilityCard'
import { TodayHeroCard } from '@/features/today/components/TodayHeroCard'
import { TodayObligationsCard } from '@/features/today/components/TodayObligationsCard'
import { TodayQuickActionsCard } from '@/features/today/components/TodayQuickActionsCard'
import { TodayRiskBanner } from '@/features/today/components/TodayRiskBanner'
import { TodaySummaryCards } from '@/features/today/components/TodaySummaryCards'
import { useTodayScreenController } from '@/features/today/hooks/useTodayScreenController'
import { useI18n } from '@/shared/i18n/useI18n'
import { StatusCard } from '@/shared/ui/StatusCard'
import { Screen } from '@/shared/ui/Screen'

export function TodayScreen() {
  const controller = useTodayScreenController()
  const { t } = useI18n()

  if (controller.status === 'error') {
    return (
      <Screen subtitle={t('screen.today.subtitle')} title={t('screen.today.title')} aside={null}>
        <StatusCard message={controller.errorMessage ?? t('status.loadError')} />
      </Screen>
    )
  }

  if (controller.status === 'loading' || controller.settings === null || controller.snapshot === null) {
    return (
      <Screen subtitle={t('screen.today.subtitle')} title={t('screen.today.title')} aside={null}>
        <StatusCard message={t('status.loadingBudget')} />
      </Screen>
    )
  }

  return (
    <Screen
      subtitle={t('screen.today.subtitle')}
      title={t('screen.today.title')}
      aside={
        <button className="ghost-button" onClick={() => void controller.refresh()} type="button">
          {t('common.refresh')}
        </button>
      }
    >
      <TodayHeroCard currency={controller.settings.currency} snapshot={controller.snapshot} />
      <TodayRiskBanner settings={controller.settings} snapshot={controller.snapshot} />
      <TodaySummaryCards currency={controller.settings.currency} snapshot={controller.snapshot} />
      <TodayQuickActionsCard viewModel={controller.quickActions} />
      {controller.affordabilityResult ? (
        <TodayAffordabilityCard
          affordabilityResult={controller.affordabilityResult}
          currency={controller.settings.currency}
        />
      ) : null}
      <TodayObligationsCard currency={controller.settings.currency} snapshot={controller.snapshot} />
    </Screen>
  )
}
