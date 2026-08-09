export type EntitlementStatus = 'active' | 'grace' | 'expired' | 'revoked'
export type AccessTier = 'free' | 'full'

export interface AccessUser {
  email: string
  id: string
}

export interface AccessEntitlement {
  expiresAt: Date | null
  status: EntitlementStatus
  tier: AccessTier
}

export interface StoredEmailCode {
  attempts: number
  codeDigest: Buffer
  expiresAt: Date
  id: string
}

export interface StoredAccessSession {
  entitlement: AccessEntitlement | null
  user: AccessUser
}

export interface CreateEmailCodeInput {
  codeDigest: Buffer
  cooldownSince: Date
  emailLimit: number
  emailNormalized: string
  emailWindowSince: Date
  expiresAt: Date
  ipLimit: number
  ipWindowSince: Date
  now: Date
  requestFingerprint: Buffer
}

export type CreateEmailCodeResult =
  | { kind: 'created'; codeId: string }
  | { kind: 'suppressed' }
  | { kind: 'ip-rate-limited' }

export interface CreateSessionInput {
  codeId: string
  emailDisplay: string
  emailNormalized: string
  now: Date
  publicUserId: string
  sessionDigest: Buffer
  sessionExpiresAt: Date
}

export interface AccessRepository {
  close: () => Promise<void>
  consumeCodeAndCreateSession: (
    input: CreateSessionInput,
  ) => Promise<StoredAccessSession | null>
  createEmailCode: (
    input: CreateEmailCodeInput,
  ) => Promise<CreateEmailCodeResult>
  getActiveEmailCode: (
    emailNormalized: string,
    now: Date,
    maxAttempts: number,
  ) => Promise<StoredEmailCode | null>
  getSession: (
    sessionDigest: Buffer,
    now: Date,
  ) => Promise<StoredAccessSession | null>
  incrementEmailCodeAttempts: (
    codeId: string,
    now: Date,
    maxAttempts: number,
  ) => Promise<void>
  invalidateEmailCode: (codeId: string, now: Date) => Promise<void>
  ping: () => Promise<void>
  revokeSession: (sessionDigest: Buffer, now: Date) => Promise<void>
}

export interface AccessEmailSender {
  sendCode: (input: {
    code: string
    expiresInMinutes: number
    to: string
  }) => Promise<void>
  sendPlusBetaRequest: (input: {
    requestedAt: Date
    user: AccessUser
  }) => Promise<void>
  verify: () => Promise<void>
}

export interface EntitlementTokenSigner {
  sign: (input: {
    entitlement: AccessEntitlement
    now: Date
    userId: string
  }) => Promise<string>
}
