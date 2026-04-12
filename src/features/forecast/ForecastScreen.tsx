import { ForecastOverviewCard } from '@/features/forecast/components/ForecastOverviewCard'
import { ForecastTimelineCard } from '@/features/forecast/components/ForecastTimelineCard'
import { useForecastScreenController } from '@/features/forecast/hooks/useForecastScreenController'
import { useI18n } from '@/shared/i18n/useI18n'
import { Screen } from '@/shared/ui/Screen'
import { StatusCard } from '@/shared/ui/StatusCard'

export function ForecastScreen() {
  const controller = useForecastScreenController()
  const { t } = useI18n()

  if (!controller.isReady || controller.overview === null || controller.timeline === null) {
    return (
      <Screen subtitle={t('screen.forecast.subtitle')} title={t('screen.forecast.title')} aside={null}>
        <StatusCard message={t('status.forecastLoading')} />
      </Screen>
    )
  }

  return (
    <Screen
      subtitle={t('screen.forecast.subtitle')}
      title={t('screen.forecast.title')}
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
