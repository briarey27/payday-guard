import { afterEach, describe, expect, it } from 'vitest'

import {
  applyAccessSession,
  accessStoreSelectors,
  ANONYMOUS_ACCESS_STATE,
  setDevAccessTier,
  toAccessState,
  useAccessStore,
} from '@/app/access/access-store'

describe('access store', () => {
  afterEach(() => {
    globalThis.localStorage.removeItem('nuqora:dev-access-tier')
    useAccessStore.setState(ANONYMOUS_ACCESS_STATE, true)
  })

  it('starts anonymous with Free capabilities', () => {
    const state = useAccessStore.getState()

    expect(state).toEqual(ANONYMOUS_ACCESS_STATE)
    expect(accessStoreSelectors.capabilities(state)).toMatchObject({
      activeFinancialEventLimit: 5,
      canConfigureAdvancedRules: false,
      canUseDetailedTracking: false,
    })
  })

  it('derives Full capabilities from an active Full entitlement', () => {
    applyAccessSession({
      entitlement: {
        expiresAt: '2026-09-01T00:00:00.000Z',
        status: 'active',
        tier: 'full',
      },
      user: {
        email: 'alex@example.com',
        id: 'user-1',
      },
    })

    expect(accessStoreSelectors.capabilities(useAccessStore.getState())).toMatchObject({
      activeFinancialEventLimit: null,
      canConfigureAdvancedRules: true,
      canUseDetailedTracking: true,
    })
  })

  it('persists a development tier override and derives capabilities from it', () => {
    setDevAccessTier('full')

    const state = useAccessStore.getState()
    expect(state).toMatchObject({
      devTierOverride: 'full',
      tier: 'free',
    })
    expect(accessStoreSelectors.effectiveTier(state)).toBe('full')
    expect(accessStoreSelectors.capabilities(state)).toMatchObject({
      activeFinancialEventLimit: null,
      canConfigureAdvancedRules: true,
      canUseDetailedTracking: true,
    })
    expect(globalThis.localStorage.getItem('nuqora:dev-access-tier')).toBe('full')
  })

  it('can force Free capabilities over an authenticated Full session in development', () => {
    applyAccessSession({
      entitlement: {
        expiresAt: null,
        status: 'active',
        tier: 'full',
      },
      user: {
        email: 'alex@example.com',
        id: 'user-1',
      },
    })
    setDevAccessTier('free')

    expect(accessStoreSelectors.effectiveTier(useAccessStore.getState())).toBe('free')
    expect(accessStoreSelectors.capabilities(useAccessStore.getState())).toMatchObject({
      activeFinancialEventLimit: 5,
      canConfigureAdvancedRules: false,
      canUseDetailedTracking: false,
    })
  })

  it.each(['active', 'grace'] as const)(
    'activates Full for a Full entitlement with %s status',
    (status) => {
      expect(toAccessState({
        entitlement: {
          expiresAt: null,
          status,
          tier: 'full',
        },
        user: {
          email: 'alex@example.com',
          id: 'user-1',
        },
      })).toMatchObject({
        entitlementStatus: status,
        identityStatus: 'authenticated',
        tier: 'full',
      })
    },
  )

  it.each(['expired', 'revoked'] as const)(
    'keeps the user on Free when a Full entitlement is %s',
    (status) => {
      expect(toAccessState({
        entitlement: {
          expiresAt: null,
          status,
          tier: 'full',
        },
        user: {
          email: 'alex@example.com',
          id: 'user-1',
        },
      })).toMatchObject({
        entitlementStatus: status,
        identityStatus: 'authenticated',
        tier: 'free',
      })
    },
  )
})
