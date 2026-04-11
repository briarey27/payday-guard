import { TodayAffordabilityCard } from '@/features/today/components/TodayAffordabilityCard'
import { TodayHeroCard } from '@/features/today/components/TodayHeroCard'
import { TodayObligationsCard } from '@/features/today/components/TodayObligationsCard'
import { TodayQuickActionsCard } from '@/features/today/components/TodayQuickActionsCard'
import { TodayRiskBanner } from '@/features/today/components/TodayRiskBanner'
import { TodaySummaryCards } from '@/features/today/components/TodaySummaryCards'
import { useTodayScreenController } from '@/features/today/hooks/useTodayScreenController'
import { StatusCard } from '@/shared/ui/StatusCard'
import { Screen } from '@/shared/ui/Screen'

export function TodayScreen() {
  const controller = useTodayScreenController()

  if (controller.status === 'error') {
    return (
      <Screen subtitle="Today" title="Safe spending" aside={null}>
        <StatusCard message={controller.errorMessage ?? 'Unable to load the app state.'} />
      </Screen>
    )
  }

  if (controller.status === 'loading' || controller.settings === null || controller.snapshot === null) {
    return (
      <Screen subtitle="Today" title="Safe spending" aside={null}>
        <StatusCard message="Loading local budget data..." />
      </Screen>
    )
  }

  return (
    <Screen
      subtitle="Today"
      title="Safe spending"
      aside={
        <button className="ghost-button" onClick={() => void controller.refresh()} type="button">
          Refresh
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
