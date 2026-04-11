import { Suspense, useEffect } from 'react'

import { NavLink, Outlet } from 'react-router-dom'

import { useAppStore } from '@/app/state/app-store'
import { appStoreSelectors } from '@/app/state/app-store.selectors'

const navItems = [
  { to: '/', label: 'Today', end: true },
  { to: '/forecast', label: 'Forecast' },
  { to: '/stats', label: 'Stats' },
  { to: '/settings', label: 'Settings' },
]

export function AppShell() {
  const initialize = useAppStore(appStoreSelectors.initialize)
  const status = useAppStore(appStoreSelectors.status)

  useEffect(() => {
    if (status === 'idle') {
      void initialize()
    }
  }, [initialize, status])

  return (
    <div className="app-shell">
      <header className="app-header">
        <div>
          <p className="eyebrow">Paycheck guardrail</p>
          <h1>Payday Guard</h1>
        </div>
        <p className="app-subtitle">
          How much can you safely spend today without breaking future obligations?
        </p>
      </header>

      <main className="app-main">
        <Suspense fallback={<div className="card">Loading screen...</div>}>
          <Outlet />
        </Suspense>
      </main>

      <nav className="bottom-nav" aria-label="Primary">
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
