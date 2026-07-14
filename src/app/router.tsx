import { createBrowserRouter } from 'react-router-dom'

import { AppShell } from '@/app/AppShell'

export const appRouter = createBrowserRouter([
  {
    path: '*',
    element: <AppShell />,
  },
])
