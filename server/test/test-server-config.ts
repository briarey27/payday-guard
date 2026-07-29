import type { ServerConfig } from '../config.js'

export const TEST_SERVER_CONFIG: ServerConfig = {
  appOrigin: 'https://money.nuqora.app',
  authHmacSecret: Buffer.alloc(32, 7),
  cookieName: 'nuqora_session',
  cookieSecure: false,
  databasePoolMax: 2,
  databaseUrl: 'postgresql://test.invalid/nuqora',
  email: { mode: 'console' },
  entitlement: {
    audience: 'nuqora-money-pwa',
    issuer: 'https://api.nuqora.app',
    keyId: 'test-key',
    privateKeyPath: '/unused/test-key.pem',
    ttlSeconds: 604_800,
  },
  host: '127.0.0.1',
  logger: false,
  nodeEnv: 'test',
  otp: {
    cooldownSeconds: 60,
    emailLimitPerHour: 5,
    ipLimitPerHour: 20,
    maxAttempts: 5,
    ttlSeconds: 600,
  },
  port: 3001,
  sessionTtlSeconds: 2_592_000,
  trustProxy: false,
}
