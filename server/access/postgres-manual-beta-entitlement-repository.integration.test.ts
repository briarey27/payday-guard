// @vitest-environment node

import {
  afterAll,
  beforeAll,
  describe,
  expect,
  it,
} from 'vitest'
import { Pool, type QueryResultRow } from 'pg'

import { ManualBetaEntitlementService } from './manual-beta-entitlement.js'
import { createPostgresAccessRepository } from './postgres-access-repository.js'
import { createPostgresManualBetaEntitlementRepository } from './postgres-manual-beta-entitlement-repository.js'

interface CountRow extends QueryResultRow {
  count: number
}

interface SeedAccountRow extends QueryResultRow {
  id: string
}

const databaseUrl = process.env.TEST_DATABASE_URL
const describeWithDatabase = databaseUrl ? describe : describe.skip

describeWithDatabase('Postgres manual beta entitlement integration', () => {
  const adminPool = new Pool({
    connectionString: databaseUrl ?? '',
    max: 1,
  })
  const accessRepository = createPostgresAccessRepository({
    connectionString: databaseUrl ?? '',
    max: 1,
  })
  const betaRepository = createPostgresManualBetaEntitlementRepository({
    connectionString: databaseUrl ?? '',
  })
  const now = new Date('2026-07-29T12:00:00.000Z')
  const service = new ManualBetaEntitlementService(
    betaRepository,
    () => now,
  )
  const email = 'beta-operator-integration@example.com'
  const publicId = 'beta-operator-integration-public-id'
  const sessionDigest = Buffer.alloc(32, 8)
  let accountId = ''

  beforeAll(async () => {
    const accountResult = await adminPool.query<SeedAccountRow>(
      `
        insert into nuqora_access.accounts (
          public_id,
          email_normalized,
          email_display,
          verified_at,
          created_at,
          updated_at
        )
        values ($1, $2, $2, $3, $3, $3)
        on conflict (email_normalized)
        do update set
          email_display = excluded.email_display,
          verified_at = excluded.verified_at,
          updated_at = excluded.updated_at,
          deleted_at = null
        returning id::text
      `,
      [publicId, email, now],
    )
    accountId = accountResult.rows[0]?.id ?? ''

    await adminPool.query(
      `
        insert into nuqora_access.sessions (
          account_id,
          token_digest,
          expires_at,
          created_at
        )
        values ($1, $2, $3, $4)
        on conflict (token_digest) do nothing
      `,
      [
        accountId,
        sessionDigest,
        new Date('2026-08-29T12:00:00.000Z'),
        now,
      ],
    )
  })

  afterAll(async () => {
    await adminPool.query(
      'delete from nuqora_access.entitlement_audit where account_id = $1',
      [accountId],
    )
    await adminPool.query(
      'delete from nuqora_access.entitlements where account_id = $1',
      [accountId],
    )
    await adminPool.query(
      'delete from nuqora_access.sessions where account_id = $1',
      [accountId],
    )
    await adminPool.query(
      'delete from nuqora_access.accounts where id = $1',
      [accountId],
    )
    await Promise.all([
      accessRepository.close(),
      betaRepository.close(),
      adminPool.end(),
    ])
  })

  it('grants, audits, refreshes, and revokes Full access atomically', async () => {
    const expiresAt = new Date('2026-09-01T00:00:00.000Z')
    const grantResult = await service.grant({
      email,
      expiresAt,
      operatorId: 'integration-operator',
      reason: 'Approved beta tester',
    })

    expect(grantResult).toEqual({
      entitlement: {
        expiresAt,
        status: 'active',
        tier: 'full',
      },
      kind: 'changed',
      userId: publicId,
    })
    await expect(
      accessRepository.getSession(sessionDigest, now),
    ).resolves.toMatchObject({
      entitlement: {
        expiresAt,
        status: 'active',
        tier: 'full',
      },
    })

    const shorterGrant = await service.grant({
      email,
      expiresAt: new Date('2026-08-15T00:00:00.000Z'),
      operatorId: 'integration-operator',
      reason: 'Repeated beta grant',
    })

    expect(shorterGrant.kind).toBe('unchanged')
    await expect(adminPool.query<CountRow>(
      `
        select count(*)::int as count
        from nuqora_access.entitlement_audit
        where account_id = $1
      `,
      [accountId],
    )).resolves.toMatchObject({
      rows: [{ count: 1 }],
    })

    const revokeResult = await service.revoke({
      email,
      operatorId: 'integration-operator',
      reason: 'Beta access ended',
    })

    expect(revokeResult).toMatchObject({
      entitlement: {
        status: 'revoked',
        tier: 'full',
      },
      kind: 'changed',
      userId: publicId,
    })
    await expect(
      accessRepository.getSession(sessionDigest, now),
    ).resolves.toMatchObject({
      entitlement: {
        status: 'revoked',
        tier: 'full',
      },
    })
    await expect(adminPool.query<CountRow>(
      `
        select count(*)::int as count
        from nuqora_access.entitlement_audit
        where account_id = $1
      `,
      [accountId],
    )).resolves.toMatchObject({
      rows: [{ count: 2 }],
    })
  })

  it('never revokes an active payment entitlement', async () => {
    await adminPool.query(
      `
        update nuqora_access.entitlements
        set
          status = 'active',
          source = 'payment',
          source_reference = 'test-payment',
          updated_at = $2
        where account_id = $1
          and product_key = 'nuqora-money'
      `,
      [accountId, now],
    )

    const result = await service.revoke({
      email,
      operatorId: 'integration-operator',
      reason: 'Should not affect paid access',
    })

    expect(result).toMatchObject({
      kind: 'protected-entitlement',
      source: 'payment',
      userId: publicId,
    })
    await expect(adminPool.query<CountRow>(
      `
        select count(*)::int as count
        from nuqora_access.entitlement_audit
        where account_id = $1
      `,
      [accountId],
    )).resolves.toMatchObject({
      rows: [{ count: 2 }],
    })
  })
})
