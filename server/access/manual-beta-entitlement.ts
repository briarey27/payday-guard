import { z } from 'zod'

import { normalizeEmail } from './security.js'
import type {
  AccessEntitlement,
  EntitlementStatus,
} from './types.js'

export type ManualBetaAction = 'grant' | 'revoke'

export interface ManualBetaRepositoryInput {
  action: ManualBetaAction
  emailNormalized: string
  expiresAt: Date | null
  now: Date
  operatorId: string
  reason: string
}

export type ManualBetaRepositoryResult =
  | { kind: 'account-not-found' }
  | {
    entitlement: AccessEntitlement | null
    kind: 'unchanged'
    userId: string
  }
  | {
    entitlement: AccessEntitlement
    kind: 'protected-entitlement'
    source: 'payment' | 'support'
    userId: string
  }
  | {
    entitlement: AccessEntitlement
    kind: 'changed'
    userId: string
  }

export interface ManualBetaEntitlementRepository {
  change: (
    input: ManualBetaRepositoryInput,
  ) => Promise<ManualBetaRepositoryResult>
  close: () => Promise<void>
}

export interface ManualBetaGrantInput {
  email: string
  expiresAt: Date
  operatorId: string
  reason: string
}

export interface ManualBetaRevokeInput {
  email: string
  operatorId: string
  reason: string
}

const emailSchema = z.email().max(320)
const operatorIdSchema = z.string().trim().min(2).max(120)
const reasonSchema = z.string().trim().min(3).max(500)

function parseSharedInput(input: {
  email: string
  operatorId: string
  reason: string
}) {
  const email = input.email.trim().normalize('NFKC')

  return {
    emailNormalized: normalizeEmail(emailSchema.parse(email)),
    operatorId: operatorIdSchema.parse(input.operatorId),
    reason: reasonSchema.parse(input.reason),
  }
}

export class ManualBetaEntitlementService {
  readonly #clock: () => Date
  readonly #repository: ManualBetaEntitlementRepository

  constructor(
    repository: ManualBetaEntitlementRepository,
    clock: () => Date = () => new Date(),
  ) {
    this.#clock = clock
    this.#repository = repository
  }

  async grant(input: ManualBetaGrantInput) {
    const now = this.#clock()

    if (
      !(input.expiresAt instanceof Date) ||
      Number.isNaN(input.expiresAt.getTime()) ||
      input.expiresAt <= now
    ) {
      throw new Error('Beta Full access expiry must be in the future.')
    }

    return this.#repository.change({
      action: 'grant',
      ...parseSharedInput(input),
      expiresAt: input.expiresAt,
      now,
    })
  }

  async revoke(input: ManualBetaRevokeInput) {
    return this.#repository.change({
      action: 'revoke',
      ...parseSharedInput(input),
      expiresAt: null,
      now: this.#clock(),
    })
  }
}

export function isEffectiveEntitlement(
  status: EntitlementStatus,
  expiresAt: Date | null,
  now: Date,
) {
  return (
    (status === 'active' || status === 'grace') &&
    (!expiresAt || expiresAt > now)
  )
}
