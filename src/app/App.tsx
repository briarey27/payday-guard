import { RouterProvider } from 'react-router-dom'
import { useMemo, useState } from 'react'

import { useAppStore } from '@/app/state/app-store'
import { appStoreSelectors } from '@/app/state/app-store.selectors'
import { appRouter } from '@/app/router'
import { LocaleProvider } from '@/shared/i18n/LocaleProvider'
import { detectPreferredLocale } from '@/shared/i18n/locales'

export function App() {
  const settings = useAppStore(appStoreSelectors.settings)
  const [browserLocale] = useState(() => detectPreferredLocale())
  const locale = useMemo(() => settings?.locale ?? browserLocale, [browserLocale, settings?.locale])

  return (
    <LocaleProvider locale={locale}>
      <RouterProvider router={appRouter} />
    </LocaleProvider>
  )
}
