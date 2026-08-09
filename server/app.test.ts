// @vitest-environment node

import type { FastifyInstance } from 'fastify'
import { afterEach, describe, expect, it } from 'vitest'

import { buildAccessServer } from './app.js'
import { createTestAccessService } from './test/create-test-access-service.js'
import { TEST_SERVER_CONFIG } from './test/test-server-config.js'

const openApps: FastifyInstance[] = []

function createApp() {
  const testAccess = createTestAccessService()
  const app = buildAccessServer(TEST_SERVER_CONFIG, testAccess.service)
  openApps.push(app)

  return {
    app,
    ...testAccess,
  }
}

afterEach(async () => {
  await Promise.all(openApps.splice(0).map((app) => app.close()))
})

describe('access API', () => {
  it('requires the exact PWA Origin for state-changing requests', async () => {
    const { app } = createApp()

    const response = await app.inject({
      method: 'POST',
      payload: { email: 'alex@example.com' },
      url: '/v1/auth/email/code',
    })

    expect(response.statusCode).toBe(403)
    expect(response.json()).toEqual({
      error: { code: 'origin_not_allowed' },
    })
  })

  it('keeps the code-request response generic and enables credentialed CORS', async () => {
    const { app, sentEmails } = createApp()

    const response = await app.inject({
      headers: {
        origin: TEST_SERVER_CONFIG.appOrigin,
      },
      method: 'POST',
      payload: { email: 'alex@example.com' },
      url: '/v1/auth/email/code',
    })

    expect(response.statusCode).toBe(202)
    expect(response.body).toBe('')
    expect(response.headers['access-control-allow-origin']).toBe(
      TEST_SERVER_CONFIG.appOrigin,
    )
    expect(response.headers['access-control-allow-credentials']).toBe('true')
    expect(sentEmails).toHaveLength(1)
  })

  it('validates requests without returning schema internals', async () => {
    const { app } = createApp()

    const response = await app.inject({
      headers: {
        origin: TEST_SERVER_CONFIG.appOrigin,
      },
      method: 'POST',
      payload: {
        email: 'not-an-email',
        unexpected: 'value',
      },
      url: '/v1/auth/email/code',
    })

    expect(response.statusCode).toBe(400)
    expect(response.json()).toEqual({
      error: { code: 'invalid_request' },
    })
  })

  it('sets an HttpOnly session cookie, restores it, and revokes it', async () => {
    const { app } = createApp()
    await app.inject({
      headers: { origin: TEST_SERVER_CONFIG.appOrigin },
      method: 'POST',
      payload: { email: 'alex@example.com' },
      url: '/v1/auth/email/code',
    })

    const verifyResponse = await app.inject({
      headers: { origin: TEST_SERVER_CONFIG.appOrigin },
      method: 'POST',
      payload: {
        code: '123456',
        email: 'alex@example.com',
      },
      url: '/v1/auth/email/verify',
    })

    expect(verifyResponse.statusCode).toBe(200)
    expect(verifyResponse.json()).toMatchObject({
      entitlement: null,
      entitlementToken: null,
      user: {
        email: 'alex@example.com',
      },
    })
    const setCookie = String(verifyResponse.headers['set-cookie'])
    expect(setCookie).toContain('nuqora_session=test-session-token')
    expect(setCookie).toContain('HttpOnly')
    expect(setCookie).toContain('SameSite=Lax')
    expect(setCookie).not.toContain('Domain=')
    const cookie = setCookie.split(';')[0]

    const sessionResponse = await app.inject({
      headers: { cookie },
      method: 'GET',
      url: '/v1/auth/session',
    })
    expect(sessionResponse.statusCode).toBe(200)
    expect(sessionResponse.json()).toMatchObject({
      user: { email: 'alex@example.com' },
    })

    const signOutResponse = await app.inject({
      headers: {
        cookie,
        origin: TEST_SERVER_CONFIG.appOrigin,
      },
      method: 'POST',
      url: '/v1/auth/sign-out',
    })
    expect(signOutResponse.statusCode).toBe(204)

    const revokedResponse = await app.inject({
      headers: { cookie },
      method: 'GET',
      url: '/v1/auth/session',
    })
    expect(revokedResponse.statusCode).toBe(401)
  })

  it('accepts a Plus beta request only from a verified session', async () => {
    const { app, sentPlusBetaRequests } = createApp()

    const anonymousResponse = await app.inject({
      headers: { origin: TEST_SERVER_CONFIG.appOrigin },
      method: 'POST',
      url: '/v1/access/plus-beta-request',
    })
    expect(anonymousResponse.statusCode).toBe(401)

    await app.inject({
      headers: { origin: TEST_SERVER_CONFIG.appOrigin },
      method: 'POST',
      payload: { email: 'alex@example.com' },
      url: '/v1/auth/email/code',
    })
    const verifyResponse = await app.inject({
      headers: { origin: TEST_SERVER_CONFIG.appOrigin },
      method: 'POST',
      payload: {
        code: '123456',
        email: 'alex@example.com',
      },
      url: '/v1/auth/email/verify',
    })
    const cookie = String(verifyResponse.headers['set-cookie']).split(';')[0]

    const requestResponse = await app.inject({
      headers: {
        cookie,
        origin: TEST_SERVER_CONFIG.appOrigin,
      },
      method: 'POST',
      url: '/v1/access/plus-beta-request',
    })

    expect(requestResponse.statusCode).toBe(202)
    expect(sentPlusBetaRequests).toHaveLength(1)
    expect(sentPlusBetaRequests[0]?.user.email).toBe('alex@example.com')
  })

  it('reports database readiness separately from process liveness', async () => {
    const { app, repository } = createApp()
    repository.pingError = new Error('database unavailable')

    const liveResponse = await app.inject({
      method: 'GET',
      url: '/health/live',
    })
    const readyResponse = await app.inject({
      method: 'GET',
      url: '/health/ready',
    })

    expect(liveResponse.statusCode).toBe(200)
    expect(readyResponse.statusCode).toBe(503)
  })
})
