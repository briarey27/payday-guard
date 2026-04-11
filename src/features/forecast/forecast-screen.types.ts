import type { ForecastDayView, ForecastSummary } from '@/features/forecast/forecast-model'

export interface ForecastOverviewViewModel {
  boundaryDate: string
  currency: string
  summary: ForecastSummary
}

export interface ForecastTimelineViewModel {
  currency: string
  days: ForecastDayView[]
}

export interface ForecastScreenController {
  isReady: boolean
  overview: ForecastOverviewViewModel | null
  timeline: ForecastTimelineViewModel | null
  toggleWindowSize: () => void
  windowToggleLabel: string
}
