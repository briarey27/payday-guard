import { AccessServiceError } from './errors.js'
import {
  generateEmailCode,
  generateOpaqueToken,
  normalizeEmail,
} from './security.js'
import type { SecretDigester } from './security.js'
import type {
  AccessEntitlement,
  AccessEmailSender,
  AccessRepository,
  EntitlementTokenSigner,
  StoredAccessSession,
} from './types.js'

export interface AccessSessionResponse {
  entitlement: {
    expiresAt: string | null
    status: AccessEntitlement['status']
    tier: AccessEntitlement['tier']
  } | null
  entitlementToken: string | null
  user: {
    email: string
    id: string
  }
}

interface AccessServiceConfig {
  otp: {
    cooldownSeconds: number
    emailLimitPerHour: number
    ipLimitPerHour: number
    maxAttempts: number
    ttlSeconds: number
  }
  sessionTtlSeconds: number
}

interface AccessServiceDependencies {
  clock?: () => Date
  codeGenerator?: () => string
  emailSender: AccessEmailSender
  publicIdGenerator?: () => string
  repository: AccessRepository
  secretDigester: SecretDigester
  sessionTokenGenerator?: () => string
  tokenSigner: EntitlementTokenSigner
}

function secondsBefore(now: Date, seconds: number) {
  return new Date(now.getTime() - seconds * 1_000)
}

function secondsAfter(now: Date, seconds: number) {
  return new Date(now.getTime() + seconds * 1_000)
}

function getEffectiveEntitlement(
  entitlement: AccessEntitlement | null,
  now: Date,
) {
  if (
    entitlement &&
    entitlement.expiresAt &&
    entitlement.expiresAt <= now &&
    (entitlement.status === 'active' || entitlement.status === 'grace')
  ) {
    return {
      ...entitlement,
      status: 'expired' as const,
    }
  }

  return entitlement
}

export class AccessService {
  readonly #clock: () => Date
  readonly #codeGenerator: () => string
  readonly #config: AccessServiceConfig
  readonly #emailSender: AccessEmailSender
  readonly #publicIdGenerator: () => string
  readonly #repository: AccessRepository
  readonly #secretDigester: SecretDigester
  readonly #sessionTokenGenerator: () => string
  readonly #tokenSigner: EntitlementTokenSigner

  constructor(
    config: AccessServiceConfig,
    {
      clock = () => new Date(),
      codeGenerator = generateEmailCode,
      emailSender,
      publicIdGenerator = () => generateOpaqueToken(24),
      repository,
      secretDigester,
      sessionTokenGenerator = generateOpaqueToken,
      tokenSigner,
    }: AccessServiceDependencies,
  ) {
    this.#clock = clock
    this.#codeGenerator = codeGenerator
    this.#config = config
    this.#emailSender = emailSender
    this.#publicIdGenerator = publicIdGenerator
    this.#repository = repository
    this.#secretDigester = secretDigester
    this.#sessionTokenGenerator = sessionTokenGenerator
    this.#tokenSigner = tokenSigner
  }

  async requestEmailCode(email: string, requestIp: string) {
    const now = this.#clock()
    const emailDisplay = email.trim()
    const emailNormalized = normalizeEmail(email)
    const code = this.#codeGenerator()
    const codeDigest = this.#secretDigester.digest(
      'email-code',
      `${emailNormalized}\0${code}`,
    )
    const result = await this.#repository.createEmailCode({
      codeDigest,
      cooldownSince: secondsBefore(now, this.#config.otp.cooldownSeconds),
      emailLimit: this.#config.otp.emailLimitPerHour,
      emailNormalized,
      emailWindowSince: secondsBefore(now, 3_600),
      expiresAt: secondsAfter(now, this.#config.otp.ttlSeconds),
      ipLimit: this.#config.otp.ipLimitPerHour,
      ipWindowSince: secondsBefore(now, 3_600),
      now,
      requestFingerprint: this.#secretDigester.digest('request-ip', requestIp),
    })

    if (result.kind === 'ip-rate-limited') {
      throw new AccessServiceError('rate_limited', 429)
    }

    if (result.kind === 'suppressed') {
      return
    }

    try {
      await this.#emailSender.sendCode({
        code,
        expiresInMinutes: Math.ceil(this.#config.otp.ttlSeconds / 60),
        to: emailDisplay,
      })
    } catch {
      await this.#repository.invalidateEmailCode(result.codeId, now)
      throw new AccessServiceError('email_unavailable', 503)
    }
  }

  async verifyEmailCode(email: string, code: string) {
    const now = this.#clock()
    const emailDisplay = email.trim()
    const emailNormalized = normalizeEmail(email)
    const storedCode = await this.#repository.getActiveEmailCode(
      emailNormalized,
      now,
      this.#config.otp.maxAttempts,
    )
    const actualDigest = this.#secretDigester.digest(
      'email-code',
      `${emailNormalized}\0${code}`,
    )
    const expectedDigest = storedCode?.codeDigest ??
      this.#secretDigester.digest('missing-email-code', emailNormalized)
    const matches = this.#secretDigester.matches(expectedDigest, actualDigest)

    if (!storedCode || !matches) {
      if (storedCode) {
        await this.#repository.incrementEmailCodeAttempts(
          storedCode.id,
          now,
          this.#config.otp.maxAttempts,
        )
      }

      throw new AccessServiceError('invalid_code', 401)
    }

    const sessionToken = this.#sessionTokenGenerator()
    const storedSession = await this.#repository.consumeCodeAndCreateSession({
      codeId: storedCode.id,
      emailDisplay,
      emailNormalized,
      now,
      publicUserId: this.#publicIdGenerator(),
      sessionDigest: this.#secretDigester.digest('session', sessionToken),
      sessionExpiresAt: secondsAfter(now, this.#config.sessionTtlSeconds),
    })

    if (!storedSession) {
      throw new AccessServiceError('invalid_code', 401)
    }

    return {
      response: await this.#createSessionResponse(storedSession, now),
      sessionToken,
    }
  }

  async getSession(sessionToken: string) {
    const now = this.#clock()
    const session = await this.#repository.getSession(
      this.#secretDigester.digest('session', sessionToken),
      now,
    )

    return session ? this.#createSessionResponse(session, now) : null
  }

  async requestPlusBetaAccess(sessionToken: string) {
    const now = this.#clock()
    const session = await this.#repository.getSession(
      this.#secretDigester.digest('session', sessionToken),
      now,
    )

    if (!session) {
      throw new AccessServiceError('not_authenticated', 401)
    }

    const entitlement = getEffectiveEntitlement(session.entitlement, now)
    const alreadyHasPlus = (
      entitlement?.tier === 'full' &&
      (entitlement.status === 'active' || entitlement.status === 'grace')
    )

    if (alreadyHasPlus) {
      return
    }

    try {
      await this.#emailSender.sendPlusBetaRequest({
        requestedAt: now,
        user: session.user,
      })
    } catch {
      throw new AccessServiceError('email_unavailable', 503)
    }
  }

  async signOut(sessionToken: string) {
    await this.#repository.revokeSession(
      this.#secretDigester.digest('session', sessionToken),
      this.#clock(),
    )
  }

  async checkHealth() {
    await this.#repository.ping()
  }

  async verifyEmailDelivery() {
    await this.#emailSender.verify()
  }

  async close() {
    await this.#repository.close()
  }

  async #createSessionResponse(
    session: StoredAccessSession,
    now: Date,
  ): Promise<AccessSessionResponse> {
    const entitlement = getEffectiveEntitlement(session.entitlement, now)
    const canIssueFullToken = (
      entitlement?.tier === 'full' &&
      (entitlement.status === 'active' || entitlement.status === 'grace')
    )
    const entitlementToken = canIssueFullToken
      ? await this.#tokenSigner.sign({
        entitlement,
        now,
        userId: session.user.id,
      })
      : null

    return {
      entitlement: entitlement
        ? {
          expiresAt: entitlement.expiresAt?.toISOString() ?? null,
          status: entitlement.status,
          tier: entitlement.tier,
        }
        : null,
      entitlementToken,
      user: session.user,
    }
  }
}
