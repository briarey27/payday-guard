import { createBrowserRouter } from 'react-router-dom'

import { AppShell } from '@/app/AppShell'
import { ForecastScreen } from '@/features/forecast/ForecastScreen'
import { SettingsScreen } from '@/features/settings/SettingsScreen'
import { StatsScreen } from '@/features/stats/StatsScreen'
import { TodayScreen } from '@/features/today/TodayScreen'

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
        element: <SettingsScreen />,
      },
    ],
  },
])
