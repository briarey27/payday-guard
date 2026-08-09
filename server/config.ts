import { Buffer } from 'node:buffer'

import { z } from 'zod'

const booleanString = z.enum(['true', 'false']).transform((value) => value === 'true')
const positiveInteger = z.coerce.number().int().positive()

const environmentSchema = z.strictObject({
  APP_ORIGIN: z.url(),
  AUTH_HMAC_SECRET: z.string().min(1),
  DATABASE_POOL_MAX: positiveInteger.max(50).default(10),
  DATABASE_URL: z.string().min(1),
  EMAIL_MODE: z.enum(['console', 'smtp']).default('console'),
  ENTITLEMENT_AUDIENCE: z.string().min(1).default('nuqora-money-pwa'),
  ENTITLEMENT_ISSUER: z.url(),
  ENTITLEMENT_KEY_ID: z.string().min(1),
  ENTITLEMENT_PRIVATE_KEY_PATH: z.string().min(1),
  ENTITLEMENT_TOKEN_TTL_SECONDS: positiveInteger.default(604_800),
  HOST: z.string().min(1).default('127.0.0.1'),
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  OTP_EMAIL_LIMIT_PER_HOUR: positiveInteger.default(5),
  OTP_IP_LIMIT_PER_HOUR: positiveInteger.default(20),
  OTP_MAX_ATTEMPTS: positiveInteger.max(20).default(5),
  OTP_REQUEST_COOLDOWN_SECONDS: positiveInteger.default(60),
  OTP_TTL_SECONDS: positiveInteger.default(600),
  PORT: z.coerce.number().int().min(1).max(65_535).default(3001),
  PLUS_BETA_REQUEST_TO: z.string().default(''),
  SESSION_COOKIE_NAME: z.string().min(1).default('__Host-nuqora_session'),
  SESSION_TTL_SECONDS: positiveInteger.default(2_592_000),
  SMTP_FROM: z.string().default(''),
  SMTP_HOST: z.string().default(''),
  SMTP_PASSWORD: z.string().default(''),
  SMTP_PORT: z.coerce.number().int().min(1).max(65_535).default(587),
  SMTP_SECURE: booleanString.default(false),
  SMTP_USER: z.string().default(''),
  TRUST_PROXY: z.string().default('127.0.0.1'),
}).superRefine((environment, context) => {
  const decodedSecret = Buffer.from(environment.AUTH_HMAC_SECRET, 'base64')

  if (
    !/^[A-Za-z0-9+/]+={0,2}$/.test(environment.AUTH_HMAC_SECRET) ||
    decodedSecret.byteLength < 32
  ) {
    context.addIssue({
      code: 'custom',
      message: 'AUTH_HMAC_SECRET must be at least 32 random base64-encoded bytes.',
      path: ['AUTH_HMAC_SECRET'],
    })
  }

  if (environment.NODE_ENV === 'production' && environment.EMAIL_MODE !== 'smtp') {
    context.addIssue({
      code: 'custom',
      message: 'Production requires EMAIL_MODE=smtp.',
      path: ['EMAIL_MODE'],
    })
  }

  if (
    environment.NODE_ENV === 'production' &&
    !environment.APP_ORIGIN.startsWith('https://')
  ) {
    context.addIssue({
      code: 'custom',
      message: 'Production APP_ORIGIN must use HTTPS.',
      path: ['APP_ORIGIN'],
    })
  }

  if (
    environment.NODE_ENV === 'production' &&
    !environment.ENTITLEMENT_ISSUER.startsWith('https://')
  ) {
    context.addIssue({
      code: 'custom',
      message: 'Production ENTITLEMENT_ISSUER must use HTTPS.',
      path: ['ENTITLEMENT_ISSUER'],
    })
  }

  if (
    environment.NODE_ENV === 'production' &&
    !environment.SESSION_COOKIE_NAME.startsWith('__Host-')
  ) {
    context.addIssue({
      code: 'custom',
      message: 'Production session cookies must use the __Host- prefix.',
      path: ['SESSION_COOKIE_NAME'],
    })
  }

  if (!/^postgres(?:ql)?:\/\//.test(environment.DATABASE_URL)) {
    context.addIssue({
      code: 'custom',
      message: 'DATABASE_URL must use the postgres:// or postgresql:// scheme.',
      path: ['DATABASE_URL'],
    })
  }

  if (environment.EMAIL_MODE === 'smtp') {
    for (const key of ['SMTP_FROM', 'SMTP_HOST', 'SMTP_PASSWORD', 'SMTP_USER'] as const) {
      if (!environment[key]) {
        context.addIssue({
          code: 'custom',
          message: `${key} is required when EMAIL_MODE=smtp.`,
          path: [key],
        })
      }
    }

    const plusBetaRequestTo = environment.PLUS_BETA_REQUEST_TO || environment.SMTP_USER

    if (!z.email().safeParse(plusBetaRequestTo).success) {
      context.addIssue({
        code: 'custom',
        message: 'PLUS_BETA_REQUEST_TO must be a valid email address.',
        path: ['PLUS_BETA_REQUEST_TO'],
      })
    }
  }
})

export interface ServerConfig {
  appOrigin: string
  authHmacSecret: Buffer
  cookieName: string
  cookieSecure: boolean
  databasePoolMax: number
  databaseUrl: string
  email:
    | { mode: 'console' }
    | {
      from: string
      host: string
      mode: 'smtp'
      password: string
      plusBetaRequestTo: string
      port: number
      secure: boolean
      user: string
    }
  entitlement: {
    audience: string
    issuer: string
    keyId: string
    privateKeyPath: string
    ttlSeconds: number
  }
  host: string
  logger: boolean
  nodeEnv: 'development' | 'production' | 'test'
  otp: {
    cooldownSeconds: number
    emailLimitPerHour: number
    ipLimitPerHour: number
    maxAttempts: number
    ttlSeconds: number
  }
  port: number
  sessionTtlSeconds: number
  trustProxy: boolean | string
}

function parseTrustProxy(value: string): boolean | string {
  if (value === 'true') {
    return true
  }

  if (value === 'false') {
    return false
  }

  return value
}

export function loadServerConfig(environment: NodeJS.ProcessEnv = process.env): ServerConfig {
  const parsed = environmentSchema.parse({
    APP_ORIGIN: environment.APP_ORIGIN,
    AUTH_HMAC_SECRET: environment.AUTH_HMAC_SECRET,
    DATABASE_POOL_MAX: environment.DATABASE_POOL_MAX,
    DATABASE_URL: environment.DATABASE_URL,
    EMAIL_MODE: environment.EMAIL_MODE,
    ENTITLEMENT_AUDIENCE: environment.ENTITLEMENT_AUDIENCE,
    ENTITLEMENT_ISSUER: environment.ENTITLEMENT_ISSUER,
    ENTITLEMENT_KEY_ID: environment.ENTITLEMENT_KEY_ID,
    ENTITLEMENT_PRIVATE_KEY_PATH: environment.ENTITLEMENT_PRIVATE_KEY_PATH,
    ENTITLEMENT_TOKEN_TTL_SECONDS: environment.ENTITLEMENT_TOKEN_TTL_SECONDS,
    HOST: environment.HOST,
    NODE_ENV: environment.NODE_ENV,
    OTP_EMAIL_LIMIT_PER_HOUR: environment.OTP_EMAIL_LIMIT_PER_HOUR,
    OTP_IP_LIMIT_PER_HOUR: environment.OTP_IP_LIMIT_PER_HOUR,
    OTP_MAX_ATTEMPTS: environment.OTP_MAX_ATTEMPTS,
    OTP_REQUEST_COOLDOWN_SECONDS: environment.OTP_REQUEST_COOLDOWN_SECONDS,
    OTP_TTL_SECONDS: environment.OTP_TTL_SECONDS,
    PORT: environment.PORT,
    PLUS_BETA_REQUEST_TO: environment.PLUS_BETA_REQUEST_TO,
    SESSION_COOKIE_NAME: environment.SESSION_COOKIE_NAME,
    SESSION_TTL_SECONDS: environment.SESSION_TTL_SECONDS,
    SMTP_FROM: environment.SMTP_FROM,
    SMTP_HOST: environment.SMTP_HOST,
    SMTP_PASSWORD: environment.SMTP_PASSWORD,
    SMTP_PORT: environment.SMTP_PORT,
    SMTP_SECURE: environment.SMTP_SECURE,
    SMTP_USER: environment.SMTP_USER,
    TRUST_PROXY: environment.TRUST_PROXY,
  })

  const email: ServerConfig['email'] = parsed.EMAIL_MODE === 'smtp'
    ? {
      from: parsed.SMTP_FROM,
      host: parsed.SMTP_HOST,
      mode: 'smtp',
      password: parsed.SMTP_PASSWORD,
      plusBetaRequestTo: parsed.PLUS_BETA_REQUEST_TO || parsed.SMTP_USER,
      port: parsed.SMTP_PORT,
      secure: parsed.SMTP_SECURE,
      user: parsed.SMTP_USER,
    }
    : { mode: 'console' }

  return {
    appOrigin: parsed.APP_ORIGIN,
    authHmacSecret: Buffer.from(parsed.AUTH_HMAC_SECRET, 'base64'),
    cookieName: parsed.NODE_ENV === 'production'
      ? parsed.SESSION_COOKIE_NAME
      : parsed.SESSION_COOKIE_NAME.replace(/^__Host-/, ''),
    cookieSecure: parsed.NODE_ENV === 'production',
    databasePoolMax: parsed.DATABASE_POOL_MAX,
    databaseUrl: parsed.DATABASE_URL,
    email,
    entitlement: {
      audience: parsed.ENTITLEMENT_AUDIENCE,
      issuer: parsed.ENTITLEMENT_ISSUER,
      keyId: parsed.ENTITLEMENT_KEY_ID,
      privateKeyPath: parsed.ENTITLEMENT_PRIVATE_KEY_PATH,
      ttlSeconds: parsed.ENTITLEMENT_TOKEN_TTL_SECONDS,
    },
    host: parsed.HOST,
    logger: parsed.NODE_ENV !== 'test',
    nodeEnv: parsed.NODE_ENV,
    otp: {
      cooldownSeconds: parsed.OTP_REQUEST_COOLDOWN_SECONDS,
      emailLimitPerHour: parsed.OTP_EMAIL_LIMIT_PER_HOUR,
      ipLimitPerHour: parsed.OTP_IP_LIMIT_PER_HOUR,
      maxAttempts: parsed.OTP_MAX_ATTEMPTS,
      ttlSeconds: parsed.OTP_TTL_SECONDS,
    },
    port: parsed.PORT,
    sessionTtlSeconds: parsed.SESSION_TTL_SECONDS,
    trustProxy: parseTrustProxy(parsed.TRUST_PROXY),
  }
}
