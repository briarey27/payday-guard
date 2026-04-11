import { useMemo, useState } from 'react'

import { useAppStore } from '@/app/state/app-store'
import { appStoreSelectors } from '@/app/state/app-store.selectors'
import type {
  ForecastOverviewViewModel,
  ForecastScreenController,
  ForecastTimelineViewModel,
} from '@/features/forecast/forecast-screen.types'
import { buildForecastTimeline, summarizeForecast } from '@/features/forecast/forecast-model'

export function useForecastScreenController(): ForecastScreenController {
  const [showFullWindow, setShowFullWindow] = useState(false)

  const snapshot = useAppStore(appStoreSelectors.snapshot)
  const settings = useAppStore(appStoreSelectors.settings)

  const timeline = useMemo(() => {
    if (snapshot === null) {
      return []
    }

    return buildForecastTimeline(snapshot, showFullWindow ? snapshot.forecast.length : 14)
  }, [showFullWindow, snapshot])

  const summary = useMemo(() => {
    if (snapshot === null) {
      return null
    }

    return summarizeForecast(snapshot)
  }, [snapshot])

  function toggleWindowSize() {
    setShowFullWindow((current) => !current)
  }

  const overview: ForecastOverviewViewModel | null =
    snapshot === null || settings === null || summary === null
      ? null
      : {
          boundaryDate: snapshot.nextIncomeDate ?? snapshot.boundaryDate,
          currency: settings.currency,
          summary,
        }

  const forecastTimeline: ForecastTimelineViewModel | null =
    settings === null
      ? null
      : {
          currency: settings.currency,
          days: timeline,
        }

  return {
    isReady: overview !== null && forecastTimeline !== null,
    overview,
    timeline: forecastTimeline,
    toggleWindowSize,
    windowToggleLabel: showFullWindow ? 'Show 14 days' : 'Show 35 days',
  }
}
