import type {
  AccessEntitlement,
  AccessRepository,
  CreateEmailCodeInput,
  CreateEmailCodeResult,
  CreateSessionInput,
  StoredAccessSession,
  StoredEmailCode,
} from '../access/types.js'

interface MemoryCode extends StoredEmailCode {
  consumedAt: Date | null
  emailNormalized: string
}

function digestKey(digest: Buffer) {
  return digest.toString('hex')
}

export class MemoryAccessRepository implements AccessRepository {
  closeCount = 0
  createCodeResult: CreateEmailCodeResult | null = null
  entitlement: AccessEntitlement | null = null
  invalidatedCodeIds: string[] = []
  pingError: Error | null = null
  readonly codes = new Map<string, MemoryCode>()
  readonly sessions = new Map<string, StoredAccessSession>()
  #nextCodeId = 1

  async createEmailCode(input: CreateEmailCodeInput) {
    if (this.createCodeResult) {
      return this.createCodeResult
    }

    const codeId = String(this.#nextCodeId)
    this.#nextCodeId += 1
    this.codes.set(codeId, {
      attempts: 0,
      codeDigest: input.codeDigest,
      consumedAt: null,
      emailNormalized: input.emailNormalized,
      expiresAt: input.expiresAt,
      id: codeId,
    })

    return { codeId, kind: 'created' } as const
  }

  async getActiveEmailCode(emailNormalized: string, now: Date, maxAttempts: number) {
    return [...this.codes.values()]
      .filter((code) => (
        code.emailNormalized === emailNormalized &&
        !code.consumedAt &&
        code.expiresAt > now &&
        code.attempts < maxAttempts
      ))
      .at(-1) ?? null
  }

  async incrementEmailCodeAttempts(codeId: string, now: Date, maxAttempts: number) {
    const code = this.codes.get(codeId)

    if (!code || code.consumedAt) {
      return
    }

    code.attempts += 1
    if (code.attempts >= maxAttempts) {
      code.consumedAt = now
    }
  }

  async invalidateEmailCode(codeId: string, now: Date) {
    const code = this.codes.get(codeId)

    if (code) {
      code.consumedAt = now
      this.invalidatedCodeIds.push(codeId)
    }
  }

  async consumeCodeAndCreateSession(input: CreateSessionInput) {
    const code = this.codes.get(input.codeId)

    if (!code || code.consumedAt || code.expiresAt <= input.now) {
      return null
    }

    code.consumedAt = input.now
    const session: StoredAccessSession = {
      entitlement: this.entitlement,
      user: {
        email: input.emailDisplay,
        id: input.publicUserId,
      },
    }
    this.sessions.set(digestKey(input.sessionDigest), session)
    return session
  }

  async getSession(sessionDigest: Buffer) {
    return this.sessions.get(digestKey(sessionDigest)) ?? null
  }

  async revokeSession(sessionDigest: Buffer) {
    this.sessions.delete(digestKey(sessionDigest))
  }

  async ping() {
    if (this.pingError) {
      throw this.pingError
    }
  }

  async close() {
    this.closeCount += 1
  }
}
