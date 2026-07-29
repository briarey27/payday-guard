import { createBrowserRouter } from 'react-router'

import { AppShell } from '@/app/AppShell'

export const appRouter = createBrowserRouter([
  {
    path: '*',
    element: <AppShell />,
  },
])
