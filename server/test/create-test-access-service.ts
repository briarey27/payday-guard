import { AccessService } from '../access/access-service.js'
import { SecretDigester } from '../access/security.js'
import type {
  AccessEmailSender,
  EntitlementTokenSigner,
} from '../access/types.js'
import { MemoryAccessRepository } from './memory-access-repository.js'

export const TEST_NOW = new Date('2026-07-29T12:00:00.000Z')

export interface TestEmail {
  code: string
  expiresInMinutes: number
  to: string
}

export interface TestPlusBetaRequest {
  requestedAt: Date
  user: {
    email: string
    id: string
  }
}

export function createTestAccessService(input: {
  emailSender?: AccessEmailSender
  repository?: MemoryAccessRepository
  tokenSigner?: EntitlementTokenSigner
} = {}) {
  const repository = input.repository ?? new MemoryAccessRepository()
  const sentEmails: TestEmail[] = []
  const sentPlusBetaRequests: TestPlusBetaRequest[] = []
  const emailSender = input.emailSender ?? {
    async sendCode(email: TestEmail) {
      sentEmails.push(email)
    },
    async sendPlusBetaRequest(request: TestPlusBetaRequest) {
      sentPlusBetaRequests.push(request)
    },
    async verify() {
      return Promise.resolve()
    },
  }
  const tokenSigner = input.tokenSigner ?? {
    async sign() {
      return 'signed-entitlement-token'
    },
  }
  const service = new AccessService({
    otp: {
      cooldownSeconds: 60,
      emailLimitPerHour: 5,
      ipLimitPerHour: 20,
      maxAttempts: 5,
      ttlSeconds: 600,
    },
    sessionTtlSeconds: 2_592_000,
  }, {
    clock: () => TEST_NOW,
    codeGenerator: () => '123456',
    emailSender,
    publicIdGenerator: () => 'test-public-user-id-000001',
    repository,
    secretDigester: new SecretDigester(Buffer.alloc(32, 7)),
    sessionTokenGenerator: () => 'test-session-token',
    tokenSigner,
  })

  return {
    repository,
    sentEmails,
    sentPlusBetaRequests,
    service,
  }
}
