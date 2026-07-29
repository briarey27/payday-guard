import { create } from 'zustand'

import type { AccessSession } from '@/app/access/access-api'
import {
  getProductCapabilities,
  type AccessTier,
} from '@/domain/access'

export type IdentityStatus = 'anonymous' | 'authenticated'
export type EntitlementStatus = 'none' | 'active' | 'grace' | 'expired' | 'revoked'
export type AccessSessionStatus = 'idle' | 'loading' | 'ready' | 'error'

export interface AccessState {
  email: string | null
  entitlementExpiresAt: string | null
  entitlementStatus: EntitlementStatus
  identityStatus: IdentityStatus
  sessionStatus: AccessSessionStatus
  tier: AccessTier
  userId: string | null
}

export const ANONYMOUS_ACCESS_STATE: AccessState = {
  email: null,
  entitlementExpiresAt: null,
  entitlementStatus: 'none',
  identityStatus: 'anonymous',
  sessionStatus: 'idle',
  tier: 'free',
  userId: null,
}

export const useAccessStore = create<AccessState>(() => ANONYMOUS_ACCESS_STATE)

export function toAccessState(session: AccessSession): AccessState {
  const entitlementStatus = session.entitlement?.status ?? 'none'
  const hasFullAccess = (
    Boolean(session.user) &&
    session.entitlement?.tier === 'full' &&
    (entitlementStatus === 'active' || entitlementStatus === 'grace')
  )

  return {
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
  useAccessStore.setState(toAccessState(session), true)
}

export function clearAccessSession(sessionStatus: AccessSessionStatus = 'ready') {
  useAccessStore.setState({
    ...ANONYMOUS_ACCESS_STATE,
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
  capabilities: (state: AccessState) => getProductCapabilities(state.tier),
  email: (state: AccessState) => state.email,
  entitlementExpiresAt: (state: AccessState) => state.entitlementExpiresAt,
  entitlementStatus: (state: AccessState) => state.entitlementStatus,
  identityStatus: (state: AccessState) => state.identityStatus,
  sessionStatus: (state: AccessState) => state.sessionStatus,
  tier: (state: AccessState) => state.tier,
} as const
