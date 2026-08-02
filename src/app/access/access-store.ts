import { create } from 'zustand'

import type { AccessSession } from '@/app/access/access-api'
import {
  getProductCapabilities,
  type AccessTier,
} from '@/domain/access'

export type IdentityStatus = 'anonymous' | 'authenticated'
export type EntitlementStatus = 'none' | 'active' | 'grace' | 'expired' | 'revoked'
export type AccessSessionStatus = 'idle' | 'loading' | 'ready' | 'error'

const DEV_ACCESS_TIER_STORAGE_KEY = 'nuqora:dev-access-tier'

export interface AccessState {
  devTierOverride: AccessTier | null
  email: string | null
  entitlementExpiresAt: string | null
  entitlementStatus: EntitlementStatus
  identityStatus: IdentityStatus
  sessionStatus: AccessSessionStatus
  tier: AccessTier
  userId: string | null
}

export const ANONYMOUS_ACCESS_STATE: AccessState = {
  devTierOverride: null,
  email: null,
  entitlementExpiresAt: null,
  entitlementStatus: 'none',
  identityStatus: 'anonymous',
  sessionStatus: 'idle',
  tier: 'free',
  userId: null,
}

function readDevTierOverride(): AccessTier | null {
  if (!import.meta.env.DEV) {
    return null
  }

  try {
    const storedTier = globalThis.localStorage.getItem(DEV_ACCESS_TIER_STORAGE_KEY)
    return storedTier === 'free' || storedTier === 'full' ? storedTier : null
  } catch {
    return null
  }
}

export const useAccessStore = create<AccessState>(() => ({
  ...ANONYMOUS_ACCESS_STATE,
  devTierOverride: readDevTierOverride(),
}))

export function getEffectiveAccessTier(state: AccessState): AccessTier {
  return import.meta.env.DEV ? state.devTierOverride ?? state.tier : state.tier
}

export function setDevAccessTier(tier: AccessTier) {
  if (!import.meta.env.DEV) {
    return
  }

  try {
    globalThis.localStorage.setItem(DEV_ACCESS_TIER_STORAGE_KEY, tier)
  } catch {
    // The in-memory override still works when browser storage is unavailable.
  }

  useAccessStore.setState({ devTierOverride: tier })
}

export function toAccessState(session: AccessSession): AccessState {
  const entitlementStatus = session.entitlement?.status ?? 'none'
  const hasFullAccess = (
    Boolean(session.user) &&
    session.entitlement?.tier === 'full' &&
    (entitlementStatus === 'active' || entitlementStatus === 'grace')
  )

  return {
    devTierOverride: null,
    email: session.user?.email ?? null,
    entitlementExpiresAt: session.entitlement?.expiresAt ?? null,
    entitlementStatus,
    identityStatus: session.user ? 'authenticated' : 'anonymous',
    sessionStatus: 'ready',
    tier: hasFullAccess ? 'full' : 'free',
    userId: session.user?.id ?? null,
  }
}

export function applyAccessSession(session: AccessSession) {
  const devTierOverride = useAccessStore.getState().devTierOverride
  useAccessStore.setState({
    ...toAccessState(session),
    devTierOverride,
  }, true)
}

export function clearAccessSession(sessionStatus: AccessSessionStatus = 'ready') {
  const devTierOverride = useAccessStore.getState().devTierOverride
  useAccessStore.setState({
    ...ANONYMOUS_ACCESS_STATE,
    devTierOverride,
    sessionStatus,
  }, true)
}

export function markAccessSessionLoading() {
  useAccessStore.setState({
    sessionStatus: 'loading',
  })
}

export function markAccessSessionError() {
  useAccessStore.setState({
    sessionStatus: 'error',
  })
}

export const accessStoreSelectors = {
  capabilities: (state: AccessState) => getProductCapabilities(getEffectiveAccessTier(state)),
  devTierOverride: (state: AccessState) => state.devTierOverride,
  email: (state: AccessState) => state.email,
  entitlementExpiresAt: (state: AccessState) => state.entitlementExpiresAt,
  entitlementStatus: (state: AccessState) => state.entitlementStatus,
  identityStatus: (state: AccessState) => state.identityStatus,
  sessionStatus: (state: AccessState) => state.sessionStatus,
  effectiveTier: getEffectiveAccessTier,
  tier: (state: AccessState) => state.tier,
} as const
