import { afterEach, describe, expect, it, vi } from 'vitest'

import type { AccessApiClient } from '@/app/access/access-api'
import {
  ANONYMOUS_ACCESS_STATE,
  useAccessStore,
} from '@/app/access/access-store'
import {
  bootstrapAccessSession,
  refreshAccessSession,
} from '@/app/access/useAccessSessionBootstrap'

function createClient(overrides: Partial<AccessApiClient> = {}): AccessApiClient {
  return {
    getSession: vi.fn().mockResolvedValue({
      entitlement: null,
      user: null,
    }),
    requestEmailCode: vi.fn(),
    requestPlusBetaAccess: vi.fn(),
    signOut: vi.fn(),
    verifyEmailCode: vi.fn(),
    ...overrides,
  }
}

describe('access session bootstrap', () => {
  afterEach(() => {
    useAccessStore.setState(ANONYMOUS_ACCESS_STATE, true)
  })

  it('keeps anonymous Free ready when the access API is not configured', async () => {
    await bootstrapAccessSession(null)

    expect(useAccessStore.getState()).toMatchObject({
      identityStatus: 'anonymous',
      sessionStatus: 'ready',
      tier: 'free',
    })
  })

  it('restores an authenticated Full session', async () => {
    const client = createClient({
      getSession: vi.fn().mockResolvedValue({
        entitlement: {
          expiresAt: null,
          status: 'active',
          tier: 'full',
        },
        user: {
          email: 'alex@example.com',
          id: 'user-1',
        },
      }),
    })

    await bootstrapAccessSession(client)

    expect(useAccessStore.getState()).toMatchObject({
      email: 'alex@example.com',
      identityStatus: 'authenticated',
      sessionStatus: 'ready',
      tier: 'full',
    })
  })

  it('preserves current access and reports an unavailable refresh', async () => {
    useAccessStore.setState({
      ...ANONYMOUS_ACCESS_STATE,
      email: 'alex@example.com',
      entitlementStatus: 'active',
      identityStatus: 'authenticated',
      sessionStatus: 'ready',
      tier: 'full',
      userId: 'user-1',
    }, true)
    const client = createClient({
      getSession: vi.fn().mockRejectedValue(new Error('offline')),
    })

    await expect(refreshAccessSession(client)).rejects.toThrow()

    expect(useAccessStore.getState()).toMatchObject({
      email: 'alex@example.com',
      identityStatus: 'authenticated',
      sessionStatus: 'error',
      tier: 'full',
    })
  })
})
