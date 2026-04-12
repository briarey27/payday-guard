import { RouterProvider } from 'react-router-dom'
import { useEffect, useMemo, useState } from 'react'

import { useAppStore } from '@/app/state/app-store'
import { appStoreSelectors } from '@/app/state/app-store.selectors'
import { appRouter } from '@/app/router'
import { LocaleProvider } from '@/shared/i18n/LocaleProvider'
import { detectPreferredLocale } from '@/shared/i18n/locales'

export function App() {
  const settings = useAppStore(appStoreSelectors.settings)
  const [browserLocale] = useState(() => detectPreferredLocale())
  const locale = useMemo(() => settings?.locale ?? browserLocale, [browserLocale, settings?.locale])
  const theme = settings?.theme ?? 'light'

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.dataset.theme = theme
    }
  }, [theme])

  return (
    <LocaleProvider locale={locale}>
      <RouterProvider router={appRouter} />
    </LocaleProvider>
  )
}
