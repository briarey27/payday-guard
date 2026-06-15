import { Suspense, useEffect, useState } from 'react'

import { NavLink, Outlet } from 'react-router-dom'

import { SettingsScreen } from '@/app/lazy-screens'
import { useAppStore } from '@/app/state/app-store'
import { appStoreSelectors } from '@/app/state/app-store.selectors'
import { useI18n } from '@/shared/i18n/useI18n'
import { BottomSheetModal } from '@/shared/ui/BottomSheetModal'
import { Button } from '@/shared/ui/Button'
import { Eyebrow } from '@/shared/ui/Typography'

import styles from './AppShell.module.css'

function SettingsIcon() {
  return (
    <svg aria-hidden="true" className={styles.settingsIcon} fill="none" viewBox="0 0 24 24">
      <path
        d="M10.4 3.3h3.2l.5 2.2c.5.2.9.4 1.3.7l2.1-.8 1.6 2.8-1.7 1.4c.1.5.1 1 .1 1.5s0 1-.1 1.5l1.7 1.4-1.6 2.8-2.1-.8c-.4.3-.8.5-1.3.7l-.5 2.2h-3.2l-.5-2.2c-.5-.2-.9-.4-1.3-.7l-2.1.8-1.6-2.8 1.7-1.4c-.1-.5-.1-1-.1-1.5s0-1 .1-1.5L4.9 8.2l1.6-2.8 2.1.8c.4-.3.8-.5 1.3-.7l.5-2.2Z"
        stroke="currentColor"
        strokeLinejoin="round"
        strokeWidth="1.8"
      />
      <path
        d="M12 14.8a2.8 2.8 0 1 0 0-5.6 2.8 2.8 0 0 0 0 5.6Z"
        stroke="currentColor"
        strokeWidth="1.8"
      />
    </svg>
  )
}

export function AppShell() {
  const initialize = useAppStore(appStoreSelectors.initialize)
  const status = useAppStore(appStoreSelectors.status)
  const { t } = useI18n()
  const [isSettingsOpen, setIsSettingsOpen] = useState(false)

  useEffect(() => {
    if (status === 'idle') {
      void initialize()
    }
  }, [initialize, status])

  return (
    <div className="app-shell">
      <header className="app-header">
        <div className={styles.headerTop}>
          <div>
            <Eyebrow>{t('app.name')}</Eyebrow>
            <h1>{t('app.tagline')}</h1>
          </div>
          <Button
            aria-label={t('nav.settings')}
            className={styles.settingsButton}
            variant="ghost"
            onClick={() => setIsSettingsOpen(true)}
          >
            <SettingsIcon />
          </Button>
        </div>
        <nav className="app-nav" aria-label={t('nav.primary')}>
          <NavLink to="/">{t('nav.today')}</NavLink>
          <NavLink to="/forecast">{t('nav.forecast')}</NavLink>
        </nav>
      </header>
      <main className="app-main">
        <Suspense fallback={<div className="card">{t('app.loadingScreen')}</div>}>
          <Outlet />
        </Suspense>
      </main>
      <BottomSheetModal
        closeLabel={t('settings.close')}
        open={isSettingsOpen}
        title={t('screen.settings.title')}
        onOpenChange={setIsSettingsOpen}
      >
        <Suspense fallback={<div className="card">{t('app.loadingScreen')}</div>}>
          <SettingsScreen />
        </Suspense>
      </BottomSheetModal>
    </div>
  )
}
