import { Suspense, useEffect } from 'react'

import { Outlet } from 'react-router-dom'

import { useAppStore } from '@/app/state/app-store'
import { appStoreSelectors } from '@/app/state/app-store.selectors'
import { useI18n } from '@/shared/i18n/useI18n'

export function AppShell() {
  const initialize = useAppStore(appStoreSelectors.initialize)
  const status = useAppStore(appStoreSelectors.status)
  const { t } = useI18n()

  useEffect(() => {
    if (status === 'idle') {
      void initialize()
    }
  }, [initialize, status])

  return (
    <div className="app-shell">
      <main className="app-main">
        <Suspense fallback={<div className="card">{t('app.loadingScreen')}</div>}>
          <Outlet />
        </Suspense>
      </main>
    </div>
  )
}
