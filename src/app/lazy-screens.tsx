import { lazy } from 'react'

export const TodayScreen = lazy(async () => {
  const module = await import('@/features/today/TodayScreen')
  return { default: module.TodayScreen }
})

export const ForecastScreen = lazy(async () => {
  const module = await import('@/features/forecast/ForecastScreen')
  return { default: module.ForecastScreen }
})

export const StatsScreen = lazy(async () => {
  const module = await import('@/features/stats/StatsScreen')
  return { default: module.StatsScreen }
})

export const SettingsScreen = lazy(async () => {
  const module = await import('@/features/settings/SettingsScreen')
  return { default: module.SettingsScreen }
})
