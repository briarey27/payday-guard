import { Suspense, useEffect } from 'react'

import { NavLink, Outlet } from 'react-router-dom'

import { useAppStore } from '@/app/state/app-store'
import { appStoreSelectors } from '@/app/state/app-store.selectors'
import { useI18n } from '@/shared/i18n/useI18n'

export function AppShell() {
  const initialize = useAppStore(appStoreSelectors.initialize)
  const status = useAppStore(appStoreSelectors.status)
  const { t } = useI18n()

  const navItems = [
    { to: '/', label: t('nav.today'), end: true },
    { to: '/forecast', label: t('nav.forecast') },
    { to: '/stats', label: t('nav.stats') },
    { to: '/settings', label: t('nav.settings') },
  ]

  useEffect(() => {
    if (status === 'idle') {
      void initialize()
    }
  }, [initialize, status])

  return (
    <div className="app-shell">
      <header className="app-header">
        <div>
          <p className="eyebrow">{t('app.eyebrow')}</p>
          <h1>Payday Guard</h1>
        </div>
        <p className="app-subtitle">{t('app.subtitle')}</p>
      </header>

      <main className="app-main">
        <Suspense fallback={<div className="card">{t('app.loadingScreen')}</div>}>
          <Outlet />
        </Suspense>
      </main>

      <nav className="bottom-nav" aria-label={t('nav.primary')}>
        {navItems.map((item) => (
          <NavLink
            key={item.to}
            className={({ isActive }) =>
              isActive ? 'bottom-nav__link bottom-nav__link--active' : 'bottom-nav__link'
            }
            end={item.end}
            to={item.to}
          >
            {item.label}
          </NavLink>
        ))}
      </nav>
    </div>
  )
}
