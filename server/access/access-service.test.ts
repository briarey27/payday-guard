// @vitest-environment node

import { describe, expect, it, vi } from 'vitest'

import type { AccessEmailSender } from './types.js'
import { createTestAccessService } from '../test/create-test-access-service.js'
import { MemoryAccessRepository } from '../test/memory-access-repository.js'

describe('AccessService', () => {
  it('creates and sends a short-lived code without looking up an account', async () => {
    const { sentEmails, service } = createTestAccessService()

    await service.requestEmailCode(' Alex@Example.com ', '203.0.113.10')

    expect(sentEmails).toEqual([{
      code: '123456',
      expiresInMinutes: 10,
      to: 'Alex@Example.com',
    }])
  })

  it('silently suppresses repeated email requests to avoid account discovery', async () => {
    const repository = new MemoryAccessRepository()
    repository.createCodeResult = { kind: 'suppressed' }
    const { sentEmails, service } = createTestAccessService({ repository })

    await service.requestEmailCode('alex@example.com', '203.0.113.10')

    expect(sentEmails).toEqual([])
  })

  it('invalidates an undelivered code and returns a generic service error', async () => {
    const emailSender: AccessEmailSender = {
      sendCode: vi.fn().mockRejectedValue(new Error('smtp unavailable')),
      sendPlusBetaRequest: vi.fn(),
      verify: vi.fn(),
    }
    const { repository, service } = createTestAccessService({ emailSender })

    await expect(
      service.requestEmailCode('alex@example.com', '203.0.113.10'),
    ).rejects.toMatchObject({
      code: 'email_unavailable',
      statusCode: 503,
    })
    expect(repository.invalidatedCodeIds).toEqual(['1'])
  })

  it('counts invalid attempts and never creates a session for a wrong code', async () => {
    const { repository, service } = createTestAccessService()
    await service.requestEmailCode('alex@example.com', '203.0.113.10')

    await expect(
      service.verifyEmailCode('alex@example.com', '000000'),
    ).rejects.toMatchObject({
      code: 'invalid_code',
      statusCode: 401,
    })

    expect(repository.codes.get('1')?.attempts).toBe(1)
    expect(repository.sessions.size).toBe(0)
  })

  it('creates an authenticated Free session after a valid code', async () => {
    const { service } = createTestAccessService()
    await service.requestEmailCode('alex@example.com', '203.0.113.10')

    const result = await service.verifyEmailCode(
      'alex@example.com',
      '123456',
    )

    expect(result).toEqual({
      response: {
        entitlement: null,
        entitlementToken: null,
        user: {
          email: 'alex@example.com',
          id: 'test-public-user-id-000001',
        },
      },
      sessionToken: 'test-session-token',
    })
    await expect(service.getSession('test-session-token')).resolves.toEqual(
      result.response,
    )
  })

  it('emails an operator only for a verified Free account requesting Plus beta', async () => {
    const { sentPlusBetaRequests, service } = createTestAccessService()
    await service.requestEmailCode('alex@example.com', '203.0.113.10')
    await service.verifyEmailCode('alex@example.com', '123456')

    await service.requestPlusBetaAccess('test-session-token')

    expect(sentPlusBetaRequests).toEqual([{
      requestedAt: new Date('2026-07-29T12:00:00.000Z'),
      user: {
        email: 'alex@example.com',
        id: 'test-public-user-id-000001',
      },
    }])
  })

  it('rejects a Plus beta request without a verified session', async () => {
    const { sentPlusBetaRequests, service } = createTestAccessService()

    await expect(
      service.requestPlusBetaAccess('invalid-session'),
    ).rejects.toMatchObject({
      code: 'not_authenticated',
      statusCode: 401,
    })
    expect(sentPlusBetaRequests).toEqual([])
  })

  it('does not email another Plus beta request for an active Plus account', async () => {
    const repository = new MemoryAccessRepository()
    repository.entitlement = {
      expiresAt: new Date('2026-09-01T00:00:00.000Z'),
      status: 'active',
      tier: 'full',
    }
    const { sentPlusBetaRequests, service } = createTestAccessService({ repository })
    await service.requestEmailCode('alex@example.com', '203.0.113.10')
    await service.verifyEmailCode('alex@example.com', '123456')

    await service.requestPlusBetaAccess('test-session-token')

    expect(sentPlusBetaRequests).toEqual([])
  })

  it('issues a signed token only for an active Full entitlement', async () => {
    const repository = new MemoryAccessRepository()
    repository.entitlement = {
      expiresAt: new Date('2026-09-01T00:00:00.000Z'),
      status: 'active',
      tier: 'full',
    }
    const tokenSigner = {
      sign: vi.fn().mockResolvedValue('full-token'),
    }
    const { service } = createTestAccessService({
      repository,
      tokenSigner,
    })
    await service.requestEmailCode('alex@example.com', '203.0.113.10')

    const result = await service.verifyEmailCode(
      'alex@example.com',
      '123456',
    )

    expect(result.response).toMatchObject({
      entitlement: {
        expiresAt: '2026-09-01T00:00:00.000Z',
        status: 'active',
        tier: 'full',
      },
      entitlementToken: 'full-token',
    })
    expect(tokenSigner.sign).toHaveBeenCalledOnce()
  })

  it('revokes a server session without touching any financial workspace', async () => {
    const { repository, service } = createTestAccessService()
    await service.requestEmailCode('alex@example.com', '203.0.113.10')
    await service.verifyEmailCode('alex@example.com', '123456')

    await service.signOut('test-session-token')

    expect(repository.sessions.size).toBe(0)
    await expect(service.getSession('test-session-token')).resolves.toBeNull()
  })
})
