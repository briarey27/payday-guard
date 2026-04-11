import { ForecastOverviewCard } from '@/features/forecast/components/ForecastOverviewCard'
import { ForecastTimelineCard } from '@/features/forecast/components/ForecastTimelineCard'
import { useForecastScreenController } from '@/features/forecast/hooks/useForecastScreenController'
import { Screen } from '@/shared/ui/Screen'
import { StatusCard } from '@/shared/ui/StatusCard'

export function ForecastScreen() {
  const controller = useForecastScreenController()

  if (!controller.isReady || controller.overview === null || controller.timeline === null) {
    return (
      <Screen subtitle="Outlook" title="Forecast" aside={null}>
        <StatusCard message="Forecast becomes available after local data is loaded." />
      </Screen>
    )
  }

  return (
    <Screen
      subtitle="Outlook"
      title="Forecast"
      aside={
        <button className="ghost-button" onClick={controller.toggleWindowSize} type="button">
          {controller.windowToggleLabel}
        </button>
      }
    >
      <ForecastOverviewCard viewModel={controller.overview} />
      <ForecastTimelineCard viewModel={controller.timeline} />
    </Screen>
  )
}
