import { Suspense, useEffect } from 'react'

import { NavLink, Outlet } from 'react-router-dom'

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
      <header className="app-header">
        <div>
          <p className="eyebrow">{t('app.name')}</p>
          <h1>{t('app.tagline')}</h1>
        </div>
        <nav className="app-nav" aria-label={t('nav.primary')}>
          <NavLink to="/">{t('nav.today')}</NavLink>
          <NavLink to="/forecast">{t('nav.forecast')}</NavLink>
          <NavLink to="/settings">{t('nav.settings')}</NavLink>
        </nav>
      </header>
      <main className="app-main">
        <Suspense fallback={<div className="card">{t('app.loadingScreen')}</div>}>
          <Outlet />
        </Suspense>
      </main>
    </div>
  )
}
