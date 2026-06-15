import { createBrowserRouter } from 'react-router-dom'

import { AppShell } from '@/app/AppShell'
import { ForecastScreen, TodayScreen } from '@/app/lazy-screens'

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
    ],
  },
])
