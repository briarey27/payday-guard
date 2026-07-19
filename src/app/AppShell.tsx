import {
  type KeyboardEvent,
  type PointerEvent,
  type TransitionEvent,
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

import styles from './AppShell.module.css'

const PRIMARY_SCREENS = [
  { id: 'dashboard', navKey: 'nav.today', titleKey: 'screen.today.title', Screen: TodayScreen },
  { id: 'forecast', navKey: 'nav.forecast', titleKey: 'screen.forecast.title', Screen: ForecastScreen },
  { id: 'events', navKey: 'screen.events.title', titleKey: 'screen.events.title', Screen: EventsScreen },
] as const

const MIN_SWIPE_DISTANCE = 32
const VELOCITY_THRESHOLD = 0.45

type OpenPanel = 'history' | 'settings' | null

interface DragState {
  active: boolean
  pointerId: number
  startTime: number
  startX: number
  startY: number
}

const EMPTY_DRAG: DragState = {
  active: false,
  pointerId: -1,
  startTime: 0,
  startX: 0,
  startY: 0,
}

function isInteractiveTarget(target: EventTarget | null) {
  return target instanceof Element && Boolean(
    target.closest('button, a, input, select, textarea, [data-no-swipe]'),
  )
}

function clampScreenIndex(index: number) {
  return Math.max(0, Math.min(PRIMARY_SCREENS.length - 1, index))
}

function SettingsIcon() {
  return (
    <svg aria-hidden="true" fill="none" viewBox="0 0 24 24">
      <path d="M10.4 3.3h3.2l.5 2.2c.5.2.9.4 1.3.7l2.1-.8 1.6 2.8-1.7 1.4c.1.5.1 1 .1 1.5s0 1-.1 1.5l1.7 1.4-1.6 2.8-2.1-.8c-.4.3-.8.5-1.3.7l-.5 2.2h-3.2l-.5-2.2c-.5-.2-.9-.4-1.3-.7l-2.1.8-1.6-2.8 1.7-1.4c-.1-.5-.1-1-.1-1.5s0-1 .1-1.5L4.9 8.2l1.6-2.8 2.1.8c.4-.3.8-.5 1.3-.7l.5-2.2Z" stroke="currentColor" strokeLinejoin="round" strokeWidth="1.8" />
      <path d="M12 14.8a2.8 2.8 0 1 0 0-5.6 2.8 2.8 0 0 0 0 5.6Z" stroke="currentColor" strokeWidth="1.8" />
    </svg>
  )
}

function HistoryIcon() {
  return (
    <svg aria-hidden="true" fill="none" viewBox="0 0 24 24">
      <path d="M4.8 7.2V3.8M4.8 3.8h3.4M4.8 3.8A9 9 0 1 1 3 14" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" />
      <path d="M12 7.2v5l3.2 1.9" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" />
    </svg>
  )
}

export function AppShell() {
  const initialize = useAppStore(appStoreSelectors.initialize)
  const status = useAppStore(appStoreSelectors.status)
  const settings = useAppStore(appStoreSelectors.settings)
  const snapshot = useAppStore(appStoreSelectors.snapshot)
  const guidanceProgress = useAppStore(appStoreSelectors.guidanceProgress)
  const recordGuidanceProgress = useAppStore(appStoreSelectors.recordGuidanceProgress)
  const { t } = useI18n()
  const trackRef = useRef<HTMLDivElement>(null)
  const viewportRef = useRef<HTMLElement>(null)
  const dragRef = useRef<DragState>(EMPTY_DRAG)
  const activeScreenIndexRef = useRef(0)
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

  const positionTrack = useCallback((index: number, offset = 0, animate = true) => {
    const track = trackRef.current

    if (!track) {
      return
    }

    track.dataset.dragging = animate ? 'false' : 'true'
    track.style.transform = `translate3d(calc(${-index * 100}% + ${offset}px), 0, 0)`
  }, [])

  const settleOnScreen = useCallback((index: number) => {
    const nextIndex = clampScreenIndex(index)
    const changedScreen = nextIndex !== activeScreenIndexRef.current
    activeScreenIndexRef.current = nextIndex
    setSurfaceSettled(!changedScreen)
    setActiveScreenIndex(nextIndex)
    positionTrack(nextIndex)
  }, [positionTrack])

  const requestGuidanceSurface = useCallback((surface: GuidanceSurface) => {
    const primaryIndex = PRIMARY_SCREENS.findIndex((screen) => screen.id === surface)

    if (primaryIndex >= 0) {
      setOpenPanel(null)
      settleOnScreen(primaryIndex)
      return
    }

    if (surface === 'settings' || surface === 'history') {
      setOpenPanel(surface)
      setSurfaceSettled(true)
    }
  }, [settleOnScreen])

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

  function handlePointerDown(event: PointerEvent<HTMLElement>) {
    if (isInteractiveTarget(event.target)) {
      dragRef.current = EMPTY_DRAG
      return
    }

    dragRef.current = {
      active: false,
      pointerId: event.pointerId,
      startTime: performance.now(),
      startX: event.clientX,
      startY: event.clientY,
    }
  }

  function handlePointerMove(event: PointerEvent<HTMLElement>) {
    const drag = dragRef.current

    if (drag.pointerId !== event.pointerId) {
      return
    }

    const deltaX = event.clientX - drag.startX
    const deltaY = event.clientY - drag.startY

    if (!drag.active) {
      if (Math.max(Math.abs(deltaX), Math.abs(deltaY)) < 8) {
        return
      }

      if (Math.abs(deltaY) >= Math.abs(deltaX)) {
        dragRef.current = EMPTY_DRAG
        return
      }

      drag.active = true
      setSurfaceSettled(false)
      event.currentTarget.setPointerCapture?.(event.pointerId)
    }

    const isPastStart = activeScreenIndex === 0 && deltaX > 0
    const isPastEnd = activeScreenIndex === PRIMARY_SCREENS.length - 1 && deltaX < 0
    const resistedOffset = isPastStart || isPastEnd ? deltaX * 0.22 : deltaX

    positionTrack(activeScreenIndex, resistedOffset, false)
  }

  function finishPointerGesture(event: PointerEvent<HTMLElement>, cancelled = false) {
    const drag = dragRef.current
    dragRef.current = EMPTY_DRAG

    if (drag.pointerId !== event.pointerId || !drag.active) {
      return
    }

    event.currentTarget.releasePointerCapture?.(event.pointerId)

    if (cancelled) {
      positionTrack(activeScreenIndex)
      return
    }

    const deltaX = event.clientX - drag.startX
    const elapsed = Math.max(1, performance.now() - drag.startTime)
    const velocity = Math.abs(deltaX) / elapsed
    const viewportWidth = viewportRef.current?.clientWidth ?? 320
    const distanceThreshold = Math.min(96, viewportWidth * 0.2)
    const shouldAdvance = (
      Math.abs(deltaX) >= distanceThreshold ||
      (Math.abs(deltaX) >= MIN_SWIPE_DISTANCE && velocity >= VELOCITY_THRESHOLD)
    )

    if (!shouldAdvance) {
      positionTrack(activeScreenIndex)
      return
    }

    settleOnScreen(activeScreenIndex + (deltaX < 0 ? 1 : -1))
  }

  function handleKeyDown(event: KeyboardEvent<HTMLElement>) {
    if (isInteractiveTarget(event.target)) {
      return
    }

    if (event.key === 'ArrowLeft') {
      settleOnScreen(activeScreenIndex - 1)
    }

    if (event.key === 'ArrowRight') {
      settleOnScreen(activeScreenIndex + 1)
    }
  }

  function handleTrackTransitionEnd(event: TransitionEvent<HTMLDivElement>) {
    if (event.target === trackRef.current && event.propertyName === 'transform') {
      setSurfaceSettled(true)
    }
  }

  const activeSurface: GuidanceSurface = effectiveOpenPanel ?? activeScreen.id

  return (
    <div className={styles.shell}>
      <header className={styles.header}>
        <span className="sr-only">
          {settings?.displayName ? `${t('app.name')} · ${settings.displayName}` : t('app.name')}
        </span>
        <h1 className="sr-only">{t(activeScreen.titleKey)}</h1>
        <nav aria-label={t('nav.primary')} className={styles.primaryTabs}>
          {PRIMARY_SCREENS.map((screen, index) => (
            <button
              aria-current={index === activeScreenIndex ? 'page' : undefined}
              className={index === activeScreenIndex ? styles.primaryTabActive : styles.primaryTab}
              data-no-swipe
              key={screen.id}
              type="button"
              onClick={() => settleOnScreen(index)}
            >
              {t(screen.navKey)}
            </button>
          ))}
        </nav>
      </header>

      <main
        ref={viewportRef}
        aria-label={t('nav.primary')}
        className={styles.viewport}
        onKeyDown={handleKeyDown}
        onPointerCancel={(event) => finishPointerGesture(event, true)}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={finishPointerGesture}
        tabIndex={0}
      >
        <div
          ref={trackRef}
          className={styles.track}
          data-dragging="false"
          data-testid="screen-track"
          onTransitionEnd={handleTrackTransitionEnd}
          style={{ transform: `translate3d(${-activeScreenIndex * 100}%, 0, 0)` }}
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
              <Suspense fallback={<div className="card">{t('app.loadingScreen')}</div>}>
                <Screen />
              </Suspense>
            </section>
          ))}
        </div>
      </main>

      <div aria-live="polite" className={styles.screenMarker}>
        <span className="sr-only">{activeScreenIndex + 1} / {PRIMARY_SCREENS.length}</span>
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
        <button className={styles.menuButton} type="button" onClick={() => setOpenPanel('history')}>
          <HistoryIcon />
          <span>{t('nav.history')}</span>
        </button>
        <button className={styles.menuButton} type="button" onClick={() => setOpenPanel('settings')}>
          <SettingsIcon />
          <span>{t('nav.settings')}</span>
        </button>
      </nav>

      <BottomSheetModal
        closeLabel={t('settings.close')}
        dismissible={!showOnboardingPreferences}
        open={effectiveOpenPanel === 'settings'}
        title={t(showOnboardingPreferences ? 'guidance.preferences.title' : 'screen.settings.title')}
        onAfterClose={finishOnboardingPreferencesClose}
        onOpenChange={(open) => setOpenPanel(open ? 'settings' : null)}
      >
        <Suspense fallback={<div className="card">{t('app.loadingScreen')}</div>}>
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
        <Suspense fallback={<div className="card">{t('app.loadingScreen')}</div>}>
          <HistoryPanel />
        </Suspense>
      </BottomSheetModal>

      <GuidanceController
        activeSurface={activeSurface}
        surfaceSettled={surfaceSettled}
        onRequestSurface={requestGuidanceSurface}
      />
    </div>
  )
}
