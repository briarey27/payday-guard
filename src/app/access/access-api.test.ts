import { describe, expect, it, vi } from 'vitest'

import {
  createAccessApiClient,
} from '@/app/access/access-api'

const authenticatedSession = {
  entitlement: {
    expiresAt: '2026-09-01T00:00:00.000Z',
    status: 'active',
    tier: 'full',
  },
  user: {
    email: 'alex@example.com',
    id: 'user-1',
  },
} as const

describe('access API client', () => {
  it('requests an email code without exposing whether the account exists', async () => {
    const fetchImpl = vi.fn<typeof fetch>().mockResolvedValue(
      new Response(null, { status: 202 }),
    )
    const client = createAccessApiClient({
      baseUrl: 'https://access.nuqora.app/',
      fetchImpl,
    })

    await client.requestEmailCode('  alex@example.com ')

    expect(fetchImpl).toHaveBeenCalledWith(
      'https://access.nuqora.app/v1/auth/email/code',
      expect.objectContaining({
        body: JSON.stringify({ email: 'alex@example.com' }),
        credentials: 'include',
        method: 'POST',
      }),
    )
  })

  it('verifies the code and validates the returned session contract', async () => {
    const fetchImpl = vi.fn<typeof fetch>().mockResolvedValue(
      Response.json(authenticatedSession),
    )
    const client = createAccessApiClient({
      baseUrl: 'https://access.nuqora.app',
      fetchImpl,
    })

    await expect(client.verifyEmailCode('alex@example.com', ' 123456 ')).resolves.toEqual(
      authenticatedSession,
    )
    expect(fetchImpl).toHaveBeenCalledWith(
      'https://access.nuqora.app/v1/auth/email/verify',
      expect.objectContaining({
        body: JSON.stringify({
          code: '123456',
          email: 'alex@example.com',
        }),
        credentials: 'include',
        method: 'POST',
      }),
    )
  })

  it('sends an authenticated Plus beta request without exposing identity in the body', async () => {
    const fetchImpl = vi.fn<typeof fetch>().mockResolvedValue(
      new Response(null, { status: 202 }),
    )
    const client = createAccessApiClient({
      baseUrl: 'https://access.nuqora.app',
      fetchImpl,
    })

    await client.requestPlusBetaAccess()

    expect(fetchImpl).toHaveBeenCalledWith(
      'https://access.nuqora.app/v1/access/plus-beta-request',
      expect.objectContaining({
        body: undefined,
        credentials: 'include',
        method: 'POST',
      }),
    )
  })

  it('treats an unauthenticated session response as anonymous access', async () => {
    const fetchImpl = vi.fn<typeof fetch>().mockResolvedValue(
      new Response(null, { status: 401 }),
    )
    const client = createAccessApiClient({
      baseUrl: 'https://access.nuqora.app',
      fetchImpl,
    })

    await expect(client.getSession()).resolves.toEqual({
      entitlement: null,
      user: null,
    })
  })

  it('rejects malformed session data instead of trusting it', async () => {
    const fetchImpl = vi.fn<typeof fetch>().mockResolvedValue(
      Response.json({
        entitlement: {
          expiresAt: null,
          status: 'active',
          tier: 'full',
        },
        user: null,
      }),
    )
    const client = createAccessApiClient({
      baseUrl: 'https://access.nuqora.app',
      fetchImpl,
    })

    await expect(client.getSession()).rejects.toMatchObject({
      code: 'invalid_response',
    })
  })

  it('requires a verified identity after code confirmation', async () => {
    const fetchImpl = vi.fn<typeof fetch>().mockResolvedValue(
      Response.json({
        entitlement: null,
        user: null,
      }),
    )
    const client = createAccessApiClient({
      baseUrl: 'https://access.nuqora.app',
      fetchImpl,
    })

    await expect(
      client.verifyEmailCode('alex@example.com', '123456'),
    ).rejects.toMatchObject({
      code: 'invalid_response',
    })
  })
})
