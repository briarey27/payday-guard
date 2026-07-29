// @vitest-environment node

import { describe, expect, it, vi } from 'vitest'

import {
  ManualBetaEntitlementService,
  type ManualBetaEntitlementRepository,
} from './manual-beta-entitlement.js'

function createRepository(): ManualBetaEntitlementRepository & {
  change: ReturnType<typeof vi.fn>
} {
  return {
    change: vi.fn().mockResolvedValue({
      entitlement: {
        expiresAt: new Date('2026-09-01T00:00:00.000Z'),
        status: 'active',
        tier: 'full',
      },
      kind: 'changed',
      userId: 'test-public-user-id',
    }),
    close: vi.fn(),
  }
}

describe('ManualBetaEntitlementService', () => {
  const now = new Date('2026-07-29T12:00:00.000Z')

  it('normalizes a verified account email and passes an auditable grant', async () => {
    const repository = createRepository()
    const service = new ManualBetaEntitlementService(
      repository,
      () => now,
    )

    await service.grant({
      email: ' Alex@Example.com ',
      expiresAt: new Date('2026-09-01T00:00:00.000Z'),
      operatorId: 'operator@example.com',
      reason: 'Approved beta tester',
    })

    expect(repository.change).toHaveBeenCalledWith({
      action: 'grant',
      emailNormalized: 'alex@example.com',
      expiresAt: new Date('2026-09-01T00:00:00.000Z'),
      now,
      operatorId: 'operator@example.com',
      reason: 'Approved beta tester',
    })
  })

  it('rejects a grant without a future expiry before touching PostgreSQL', async () => {
    const repository = createRepository()
    const service = new ManualBetaEntitlementService(
      repository,
      () => now,
    )

    await expect(service.grant({
      email: 'alex@example.com',
      expiresAt: now,
      operatorId: 'operator@example.com',
      reason: 'Approved beta tester',
    })).rejects.toThrow('expiry must be in the future')
    expect(repository.change).not.toHaveBeenCalled()
  })

  it('records revoke as a separate explicit action', async () => {
    const repository = createRepository()
    const service = new ManualBetaEntitlementService(
      repository,
      () => now,
    )

    await service.revoke({
      email: 'alex@example.com',
      operatorId: 'operator@example.com',
      reason: 'Tester asked to leave',
    })

    expect(repository.change).toHaveBeenCalledWith({
      action: 'revoke',
      emailNormalized: 'alex@example.com',
      expiresAt: null,
      now,
      operatorId: 'operator@example.com',
      reason: 'Tester asked to leave',
    })
  })
})
