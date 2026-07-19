import {
  type KeyboardEvent,
  type UIEvent,
  Suspense,
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react'

import {
  EventsScreen,
  ForecastScreen,
  HistoryPanel,
  SettingsScreen,
  TodayScreen,
} from '@/app/lazy-screens'
import { useAppStore } from '@/app/state/app-store'
import { appStoreSelectors } from '@/app/state/app-store.selectors'
import { useI18n } from '@/shared/i18n/useI18n'
import { GuidanceController } from '@/features/guidance/GuidanceController'
import { needsOnboardingPreferences } from '@/features/guidance/guidance-campaigns'
import type { GuidanceSurface } from '@/features/guidance/guidance-types'
import {
  ONBOARDING_PREFERENCES_MILESTONE_ID,
  ONBOARDING_PREFERENCES_MILESTONE_VERSION,
} from '@/shared/guidance'
import { BottomSheetModal } from '@/shared/ui/BottomSheetModal'
import { Button } from '@/shared/ui/Button'
import { Icon } from '@/shared/ui/Icon'
import { Surface } from '@/shared/ui/Surface'
import { Tabs } from '@/shared/ui/Tabs'
import { TransientNotice } from '@/shared/ui/TransientNotice'
import { Typography } from '@/shared/ui/Typography'

import styles from './AppShell.module.css'

const PRIMARY_SCREENS = [
  { id: 'dashboard', navKey: 'nav.today', titleKey: 'screen.today.title', Screen: TodayScreen },
  { id: 'forecast', navKey: 'nav.forecast', titleKey: 'screen.forecast.title', Screen: ForecastScreen },
  { id: 'events', navKey: 'screen.events.title', titleKey: 'screen.events.title', Screen: EventsScreen },
] as const

const SCROLL_SETTLE_DELAY = 120

type OpenPanel = 'history' | 'settings' | null

function isInteractiveTarget(target: EventTarget | null) {
  return target instanceof Element && Boolean(
    target.closest('button, a, input, select, textarea, [data-no-swipe]'),
  )
}

function clampScreenIndex(index: number) {
  return Math.max(0, Math.min(PRIMARY_SCREENS.length - 1, index))
}

export function AppShell() {
  const initialize = useAppStore(appStoreSelectors.initialize)
  const status = useAppStore(appStoreSelectors.status)
  const actionErrorMessage = useAppStore(appStoreSelectors.actionErrorMessage)
  const settings = useAppStore(appStoreSelectors.settings)
  const snapshot = useAppStore(appStoreSelectors.snapshot)
  const guidanceProgress = useAppStore(appStoreSelectors.guidanceProgress)
  const recordGuidanceProgress = useAppStore(appStoreSelectors.recordGuidanceProgress)
  const { localizeMessage, t } = useI18n()
  const viewportRef = useRef<HTMLElement>(null)
  const activeScreenIndexRef = useRef(0)
  const surfaceSettledRef = useRef(true)
  const scrollSettleTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const [activeScreenIndex, setActiveScreenIndex] = useState(0)
  const [surfaceSettled, setSurfaceSettled] = useState(true)
  const [openPanel, setOpenPanel] = useState<OpenPanel>(null)
  const [keepOnboardingPreferencesContent, setKeepOnboardingPreferencesContent] = useState(false)
  const activeScreen = PRIMARY_SCREENS[activeScreenIndex] ?? PRIMARY_SCREENS[0]
  const onboardingPreferencesRequired = (
    status === 'ready' &&
    snapshot !== null &&
    needsOnboardingPreferences(guidanceProgress, snapshot.setupIncomplete)
  )
  const effectiveOpenPanel: OpenPanel = onboardingPreferencesRequired ? 'settings' : openPanel
  const showOnboardingPreferences = (
    onboardingPreferencesRequired || keepOnboardingPreferencesContent
  )

  useEffect(() => {
    if (status === 'idle') {
      void initialize()
    }
  }, [initialize, status])

  const updateSurfaceSettled = useCallback((settled: boolean) => {
    if (surfaceSettledRef.current === settled) {
      return
    }

    surfaceSettledRef.current = settled
    setSurfaceSettled(settled)
  }, [])

  const updateActiveScreen = useCallback((index: number) => {
    const nextIndex = clampScreenIndex(index)

    if (nextIndex === activeScreenIndexRef.current) {
      return nextIndex
    }

    activeScreenIndexRef.current = nextIndex
    setActiveScreenIndex(nextIndex)
    return nextIndex
  }, [])

  const settleViewport = useCallback((viewport: HTMLElement) => {
    const viewportWidth = viewport.clientWidth

    if (viewportWidth > 0) {
      updateActiveScreen(Math.round(viewport.scrollLeft / viewportWidth))
    }

    updateSurfaceSettled(true)
  }, [updateActiveScreen, updateSurfaceSettled])

  const scrollToScreen = useCallback((index: number) => {
    const nextIndex = updateActiveScreen(index)
    const viewport = viewportRef.current

    if (!viewport) {
      updateSurfaceSettled(true)
      return
    }

    const targetLeft = nextIndex * viewport.clientWidth
    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false
    const behavior: ScrollBehavior = reducedMotion ? 'auto' : 'smooth'

    if (Math.abs(viewport.scrollLeft - targetLeft) < 1) {
      updateSurfaceSettled(true)
      return
    }

    updateSurfaceSettled(behavior === 'auto')
    viewport.scrollTo({ behavior, left: targetLeft })
  }, [updateActiveScreen, updateSurfaceSettled])

  useEffect(() => () => {
    if (scrollSettleTimerRef.current !== null) {
      clearTimeout(scrollSettleTimerRef.current)
    }
  }, [])

  const requestGuidanceSurface = useCallback((surface: GuidanceSurface) => {
    const primaryIndex = PRIMARY_SCREENS.findIndex((screen) => screen.id === surface)

    if (primaryIndex >= 0) {
      setOpenPanel(null)
      scrollToScreen(primaryIndex)
      return
    }

    if (surface === 'settings' || surface === 'history') {
      setOpenPanel(surface)
      updateSurfaceSettled(true)
    }
  }, [scrollToScreen, updateSurfaceSettled])

  const completeOnboardingPreferences = useCallback(async () => {
    setKeepOnboardingPreferencesContent(true)
    await recordGuidanceProgress({
      campaignId: ONBOARDING_PREFERENCES_MILESTONE_ID,
      version: ONBOARDING_PREFERENCES_MILESTONE_VERSION,
      status: 'completed',
    })
    setOpenPanel(null)
  }, [recordGuidanceProgress])

  const finishOnboardingPreferencesClose = useCallback(() => {
    setKeepOnboardingPreferencesContent(false)
  }, [])

  function handleViewportScroll(event: UIEvent<HTMLElement>) {
    const viewport = event.currentTarget
    updateSurfaceSettled(false)

    if (scrollSettleTimerRef.current !== null) {
      clearTimeout(scrollSettleTimerRef.current)
    }

    scrollSettleTimerRef.current = setTimeout(() => {
      scrollSettleTimerRef.current = null
      settleViewport(viewport)
    }, SCROLL_SETTLE_DELAY)
  }

  function handleViewportScrollEnd(event: UIEvent<HTMLElement>) {
    if (scrollSettleTimerRef.current !== null) {
      clearTimeout(scrollSettleTimerRef.current)
      scrollSettleTimerRef.current = null
    }

    settleViewport(event.currentTarget)
  }

  function handleKeyDown(event: KeyboardEvent<HTMLElement>) {
    if (isInteractiveTarget(event.target)) {
      return
    }

    if (event.key === 'ArrowLeft') {
      scrollToScreen(activeScreenIndex - 1)
    }

    if (event.key === 'ArrowRight') {
      scrollToScreen(activeScreenIndex + 1)
    }
  }

  const activeSurface: GuidanceSurface = effectiveOpenPanel ?? activeScreen.id

  return (
    <div className={styles.shell}>
      <header className={styles.header}>
        <Typography as="span" visuallyHidden>
          {settings?.displayName ? `${t('app.name')} · ${settings.displayName}` : t('app.name')}
        </Typography>
        <Typography as="h1" visuallyHidden>{t(activeScreen.titleKey)}</Typography>
        <Tabs
          ariaLabel={t('nav.primary')}
          items={PRIMARY_SCREENS.map((screen) => ({
            label: t(screen.navKey),
            value: screen.id,
          }))}
          value={activeScreen.id}
          onValueChange={(value) => {
            const index = PRIMARY_SCREENS.findIndex((screen) => screen.id === value)
            if (index >= 0) scrollToScreen(index)
          }}
        />
      </header>

      <main
        ref={viewportRef}
        aria-label={t('nav.primary')}
        className={styles.viewport}
        onKeyDown={handleKeyDown}
        onScroll={handleViewportScroll}
        onScrollEnd={handleViewportScrollEnd}
        tabIndex={0}
      >
        <div
          className={styles.track}
          data-testid="screen-track"
        >
          {PRIMARY_SCREENS.map(({ id, titleKey, Screen }, index) => (
            <section
              aria-hidden={index !== activeScreenIndex}
              aria-label={t(titleKey)}
              className={styles.page}
              data-testid={`screen-page-${id}`}
              inert={index !== activeScreenIndex}
              key={id}
            >
              <Suspense fallback={<Surface><Typography>{t('app.loadingScreen')}</Typography></Surface>}>
                <Screen />
              </Suspense>
            </section>
          ))}
        </div>
      </main>

      <div aria-live="polite" className={styles.screenMarker}>
        <Typography as="span" visuallyHidden>{activeScreenIndex + 1} / {PRIMARY_SCREENS.length}</Typography>
        <div aria-hidden="true" className={styles.position}>
          {PRIMARY_SCREENS.map((screen, index) => (
            <span
              className={index === activeScreenIndex ? styles.positionDotActive : styles.positionDot}
              key={screen.id}
            />
          ))}
        </div>
      </div>

      <nav aria-label={t('nav.utilities')} className={styles.floatingMenu}>
        <Button className={styles.menuButton} variant="unstyled" onClick={() => setOpenPanel('history')}>
          <Icon name="history" />
          <Typography as="span" tone="inverse" weight="semibold" truncate>{t('nav.history')}</Typography>
        </Button>
        <Button className={styles.menuButton} variant="unstyled" onClick={() => setOpenPanel('settings')}>
          <Icon name="settings" />
          <Typography as="span" tone="inverse" weight="semibold" truncate>{t('nav.settings')}</Typography>
        </Button>
      </nav>

      <BottomSheetModal
        closeLabel={t('settings.close')}
        dismissible={!showOnboardingPreferences}
        open={effectiveOpenPanel === 'settings'}
        title={t(showOnboardingPreferences ? 'guidance.preferences.title' : 'screen.settings.title')}
        onAfterClose={finishOnboardingPreferencesClose}
        onOpenChange={(open) => setOpenPanel(open ? 'settings' : null)}
      >
        <Suspense fallback={<Surface><Typography>{t('app.loadingScreen')}</Typography></Surface>}>
          <SettingsScreen
            onboarding={showOnboardingPreferences}
            onPreferencesSaved={completeOnboardingPreferences}
          />
        </Suspense>
      </BottomSheetModal>

      <BottomSheetModal
        closeLabel={t('history.close')}
        open={effectiveOpenPanel === 'history'}
        title={t('forecast.history.title')}
        onOpenChange={(open) => setOpenPanel(open ? 'history' : null)}
      >
        <Suspense fallback={<Surface><Typography>{t('app.loadingScreen')}</Typography></Surface>}>
          <HistoryPanel />
        </Suspense>
      </BottomSheetModal>

      <GuidanceController
        activeSurface={activeSurface}
        surfaceSettled={surfaceSettled}
        onRequestSurface={requestGuidanceSurface}
      />
      <TransientNotice
        message={actionErrorMessage ? localizeMessage(actionErrorMessage) : null}
        role="alert"
        tone="danger"
      />
    </div>
  )
}
