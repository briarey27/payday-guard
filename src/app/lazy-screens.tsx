import { lazy } from 'react'

export const TodayScreen = lazy(async () => {
  const module = await import('@/features/today/TodayScreen')
  return { default: module.TodayScreen }
})

export const ForecastScreen = lazy(async () => {
  const module = await import('@/features/forecast/ForecastScreen')
  return { default: module.ForecastScreen }
})

export const EventsScreen = lazy(async () => {
  const module = await import('@/features/events/EventsScreen')
  return { default: module.EventsScreen }
})

export const SettingsScreen = lazy(async () => {
  const module = await import('@/features/settings/SettingsScreen')
  return { default: module.SettingsScreen }
})

export const HistoryPanel = lazy(async () => {
  const module = await import('@/features/history/HistoryPanel')
  return { default: module.HistoryPanel }
})
