import { createBrowserRouter } from 'react-router-dom'

import { AppShell } from '@/app/AppShell'
import { ForecastScreen, SettingsScreen, StatsScreen, TodayScreen } from '@/app/lazy-screens'

export const appRouter = createBrowserRouter([
  {
    path: '/',
    element: <AppShell />,
    children: [
      {
        index: true,
        element: <TodayScreen />,
      },
      {
        path: 'forecast',
        element: <ForecastScreen />,
      },
      {
        path: 'stats',
        element: <StatsScreen />,
      },
      {
        path: 'settings',
        element: <SettingsScreen mode="app" />,
      },
      {
        path: 'plans',
        element: <SettingsScreen mode="plans" />,
      },
    ],
  },
])
