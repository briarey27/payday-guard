// @vitest-environment node

import { describe, expect, it } from 'vitest'

import { loadServerConfig } from './config.js'

const BASE_ENVIRONMENT = {
  APP_ORIGIN: 'https://money.nuqora.app',
  AUTH_HMAC_SECRET: Buffer.alloc(48, 7).toString('base64'),
  DATABASE_URL: 'postgresql://nuqora@127.0.0.1/nuqora_access',
  ENTITLEMENT_ISSUER: 'https://api.nuqora.app',
  ENTITLEMENT_KEY_ID: 'test-key',
  ENTITLEMENT_PRIVATE_KEY_PATH: '/etc/nuqora/test.pem',
  NODE_ENV: 'test',
} satisfies NodeJS.ProcessEnv

describe('server configuration', () => {
  it('uses safe test defaults and removes the Secure-only cookie prefix locally', () => {
    const config = loadServerConfig(BASE_ENVIRONMENT)

    expect(config).toMatchObject({
      appOrigin: 'https://money.nuqora.app',
      cookieName: 'nuqora_session',
      cookieSecure: false,
      nodeEnv: 'test',
      otp: {
        cooldownSeconds: 60,
        maxAttempts: 5,
        ttlSeconds: 600,
      },
    })
    expect(config.authHmacSecret).toHaveLength(48)
  })

  it('refuses console email delivery in production', () => {
    expect(() => loadServerConfig({
      ...BASE_ENVIRONMENT,
      EMAIL_MODE: 'console',
      NODE_ENV: 'production',
    })).toThrow()
  })

  it('refuses a short or malformed HMAC secret', () => {
    expect(() => loadServerConfig({
      ...BASE_ENVIRONMENT,
      AUTH_HMAC_SECRET: 'not-random',
    })).toThrow()
  })

  it('uses the SMTP account as the default Plus beta request inbox', () => {
    const config = loadServerConfig({
      ...BASE_ENVIRONMENT,
      EMAIL_MODE: 'smtp',
      SMTP_FROM: 'Nuqora <access@nuqora.app>',
      SMTP_HOST: 'smtp.example.com',
      SMTP_PASSWORD: 'secret',
      SMTP_USER: 'access@nuqora.app',
    })

    expect(config.email).toMatchObject({
      mode: 'smtp',
      plusBetaRequestTo: 'access@nuqora.app',
    })
  })
})
