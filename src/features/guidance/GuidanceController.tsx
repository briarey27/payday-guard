import { useCallback, useEffect, useMemo, useState } from 'react'

import { appStoreSelectors } from '@/app/state/app-store.selectors'
import { useAppStore } from '@/app/state/app-store'
import { GUIDANCE_CAMPAIGNS, selectNextGuidanceCampaign } from '@/features/guidance/guidance-campaigns'
import { GuidanceOverlay } from '@/features/guidance/GuidanceOverlay'
import type { GuidanceSurface } from '@/features/guidance/guidance-types'
import { WelcomeIntro } from '@/features/guidance/WelcomeIntro'
import { guidanceProgressId } from '@/shared/guidance'
import { useI18n } from '@/shared/i18n/useI18n'

interface GuidanceControllerProps {
  activeSurface: GuidanceSurface
  surfaceSettled: boolean
  onRequestSurface: (surface: GuidanceSurface) => void
}

function waitForAnchor(anchor: string, signal: AbortSignal): Promise<Element | null> {
  const findAnchor = () => document.querySelector(`[data-guide-anchor="${anchor}"]`)
  const current = findAnchor()

  if (current) {
    return Promise.resolve(current)
  }

  return new Promise((resolve) => {
    const observer = new MutationObserver(() => {
      const element = findAnchor()
      if (element) {
        finish(element)
      }
    })
    const timeout = window.setTimeout(() => finish(null), 2000)

    function finish(element: Element | null) {
      observer.disconnect()
      window.clearTimeout(timeout)
      signal.removeEventListener('abort', handleAbort)
      resolve(element)
    }

    function handleAbort() {
      finish(null)
    }

    signal.addEventListener('abort', handleAbort, { once: true })
    observer.observe(document.body, { childList: true, subtree: true })
  })
}

function waitForStablePosition(element: Element, signal: AbortSignal): Promise<void> {
  return new Promise((resolve) => {
    let previous = element.getBoundingClientRect()
    let stableFrames = 0
    let animationFrame = 0
    const startedAt = performance.now()

    function finish() {
      cancelAnimationFrame(animationFrame)
      signal.removeEventListener('abort', finish)
      resolve()
    }

    function check() {
      if (signal.aborted || !element.isConnected) {
        finish()
        return
      }

      const current = element.getBoundingClientRect()
      const moved = Math.abs(current.left - previous.left) > 0.5 || Math.abs(current.top - previous.top) > 0.5
      stableFrames = moved ? 0 : stableFrames + 1
      previous = current

      if (stableFrames >= 3 || performance.now() - startedAt > 900) {
        finish()
        return
      }

      animationFrame = requestAnimationFrame(check)
    }

    signal.addEventListener('abort', finish, { once: true })
    animationFrame = requestAnimationFrame(check)
  })
}

export function GuidanceController({
  activeSurface,
  surfaceSettled,
  onRequestSurface,
}: GuidanceControllerProps) {
  const appStatus = useAppStore(appStoreSelectors.status)
  const snapshot = useAppStore(appStoreSelectors.snapshot)
  const progress = useAppStore(appStoreSelectors.guidanceProgress)
  const recordProgress = useAppStore(appStoreSelectors.recordGuidanceProgress)
  const { t } = useI18n()
  const [hiddenCampaignIds, setHiddenCampaignIds] = useState<Set<string>>(() => new Set())
  const [resolvedTarget, setResolvedTarget] = useState<{
    campaignKey: string
    element: Element
  } | null>(null)

  const scheduledCampaign = useMemo(() => {
    if (appStatus !== 'ready' || !snapshot) {
      return null
    }

    return selectNextGuidanceCampaign(GUIDANCE_CAMPAIGNS, {
      progress,
      setupIncomplete: snapshot.setupIncomplete,
    })
  }, [appStatus, progress, snapshot])
  const campaignKey = scheduledCampaign
    ? guidanceProgressId(scheduledCampaign.id, scheduledCampaign.version)
    : null
  const campaign = campaignKey && !hiddenCampaignIds.has(campaignKey)
    ? scheduledCampaign
    : null
  const target = resolvedTarget?.campaignKey === campaignKey
    ? resolvedTarget.element
    : null

  useEffect(() => {
    if (!campaign || campaign.kind !== 'coachmark') {
      return undefined
    }

    if (activeSurface !== campaign.target.surface) {
      onRequestSurface(campaign.target.surface)
      return undefined
    }

    if (!surfaceSettled) {
      return undefined
    }

    const abortController = new AbortController()

    void (async () => {
      const element = await waitForAnchor(campaign.target.anchor, abortController.signal)

      if (!element || abortController.signal.aborted) {
        if (campaignKey) {
          setHiddenCampaignIds((current) => new Set(current).add(campaignKey))
        }
        return
      }

      const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
      element.scrollIntoView({
        behavior: reducedMotion ? 'auto' : 'smooth',
        block: 'center',
        inline: 'nearest',
      })
      await waitForStablePosition(element, abortController.signal)

      if (!abortController.signal.aborted && element.isConnected && campaignKey) {
        setResolvedTarget({ campaignKey, element })
      }
    })()

    return () => abortController.abort()
  }, [activeSurface, campaign, campaignKey, onRequestSurface, surfaceSettled])

  const finishCampaign = useCallback((
    status: 'completed' | 'dismissed',
    hideImmediately = true,
  ) => {
    if (!campaign || !campaignKey) {
      return
    }

    if (hideImmediately) {
      setResolvedTarget(null)
      setHiddenCampaignIds((current) => new Set(current).add(campaignKey))
    }
    void recordProgress({
      campaignId: campaign.id,
      version: campaign.version,
      status,
    }).then(() => {
      setHiddenCampaignIds((current) => {
        const next = new Set(current)
        next.delete(campaignKey)
        return next
      })
    }).catch(() => undefined)
  }, [campaign, campaignKey, recordProgress])

  const startWelcome = useCallback(() => finishCampaign('completed', false), [finishCampaign])
  const dismissCoachmark = useCallback(() => finishCampaign('dismissed'), [finishCampaign])

  if (!campaign) {
    return null
  }

  if (campaign.kind === 'welcome') {
    return (
      <WelcomeIntro
        body={t(campaign.bodyKey)}
        startLabel={t('guidance.welcome.start')}
        title={t(campaign.titleKey)}
        onStart={startWelcome}
      />
    )
  }

  if (!target) {
    return null
  }

  return (
    <GuidanceOverlay
      body={t(campaign.bodyKey)}
      closeLabel={t('guidance.close')}
      hintLabel={t('guidance.hintLabel')}
      target={target}
      title={t(campaign.titleKey)}
      onClose={dismissCoachmark}
    />
  )
}
