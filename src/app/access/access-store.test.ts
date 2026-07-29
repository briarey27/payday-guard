import { afterEach, describe, expect, it } from 'vitest'

import {
  applyAccessSession,
  accessStoreSelectors,
  ANONYMOUS_ACCESS_STATE,
  toAccessState,
  useAccessStore,
} from '@/app/access/access-store'

describe('access store', () => {
  afterEach(() => {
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
