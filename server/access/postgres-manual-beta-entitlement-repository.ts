import {
  Pool,
  type PoolClient,
  type QueryResultRow,
} from 'pg'

import {
  isEffectiveEntitlement,
  type ManualBetaEntitlementRepository,
  type ManualBetaRepositoryInput,
  type ManualBetaRepositoryResult,
} from './manual-beta-entitlement.js'
import type {
  AccessEntitlement,
  AccessTier,
  EntitlementStatus,
} from './types.js'

type EntitlementSource = 'manual_beta' | 'payment' | 'support'

interface AccountRow extends QueryResultRow {
  id: string
  public_id: string
}

interface EntitlementRow extends QueryResultRow {
  expires_at: Date | null
  id: string
  source: EntitlementSource
  status: EntitlementStatus
  tier: AccessTier
}

async function beginShortTransaction(client: PoolClient) {
  await client.query('begin')
  await client.query("set local statement_timeout = '5s'")
  await client.query("set local lock_timeout = '2s'")
}

async function rollbackQuietly(client: PoolClient) {
  try {
    await client.query('rollback')
  } catch {
    // Preserve the original transaction error.
  }
}

function mapEntitlement(row: EntitlementRow): AccessEntitlement {
  return {
    expiresAt: row.expires_at,
    status: row.status,
    tier: row.tier,
  }
}

function unchanged(
  account: AccountRow,
  entitlement: EntitlementRow | undefined,
): ManualBetaRepositoryResult {
  return {
    entitlement: entitlement ? mapEntitlement(entitlement) : null,
    kind: 'unchanged',
    userId: account.public_id,
  }
}

async function findAccount(
  client: PoolClient,
  emailNormalized: string,
) {
  const result = await client.query<AccountRow>(
    `
      select id::text, public_id
      from nuqora_access.accounts
      where email_normalized = $1
        and verified_at is not null
        and deleted_at is null
    `,
    [emailNormalized],
  )

  return result.rows[0]
}

async function findEntitlement(
  client: PoolClient,
  accountId: string,
) {
  const result = await client.query<EntitlementRow>(
    `
      select
        id::text,
        tier,
        status,
        expires_at,
        source
      from nuqora_access.entitlements
      where account_id = $1
        and product_key = 'nuqora-money'
      for update
    `,
    [accountId],
  )

  return result.rows[0]
}

function isProtectedEntitlement(
  entitlement: EntitlementRow,
  now: Date,
): entitlement is EntitlementRow & { source: 'payment' | 'support' } {
  return (
    entitlement.source !== 'manual_beta' &&
    isEffectiveEntitlement(
      entitlement.status,
      entitlement.expires_at,
      now,
    )
  )
}

function shouldSkipGrant(
  entitlement: EntitlementRow,
  expiresAt: Date,
  now: Date,
) {
  return (
    entitlement.source === 'manual_beta' &&
    entitlement.tier === 'full' &&
    isEffectiveEntitlement(
      entitlement.status,
      entitlement.expires_at,
      now,
    ) &&
    Boolean(
      !entitlement.expires_at ||
      entitlement.expires_at >= expiresAt,
    )
  )
}

async function grantEntitlement(
  client: PoolClient,
  accountId: string,
  input: ManualBetaRepositoryInput & { expiresAt: Date },
) {
  const result = await client.query<EntitlementRow>(
    `
      insert into nuqora_access.entitlements (
        account_id,
        product_key,
        tier,
        status,
        starts_at,
        expires_at,
        source,
        source_reference,
        created_at,
        updated_at
      )
      values ($1, 'nuqora-money', 'full', 'active', $2, $3, 'manual_beta', $4, $2, $2)
      on conflict (account_id, product_key)
      do update set
        tier = excluded.tier,
        status = excluded.status,
        starts_at = excluded.starts_at,
        expires_at = excluded.expires_at,
        source = excluded.source,
        source_reference = excluded.source_reference,
        updated_at = excluded.updated_at
      returning id::text, tier, status, expires_at, source
    `,
    [
      accountId,
      input.now,
      input.expiresAt,
      input.operatorId,
    ],
  )
  const entitlement = result.rows[0]

  if (!entitlement) {
    throw new Error('Manual beta grant did not return an entitlement.')
  }

  return entitlement
}

async function revokeEntitlement(
  client: PoolClient,
  entitlementId: string,
  input: ManualBetaRepositoryInput,
) {
  const result = await client.query<EntitlementRow>(
    `
      update nuqora_access.entitlements
      set
        status = 'revoked',
        source_reference = $2,
        updated_at = $3
      where id = $1
      returning id::text, tier, status, expires_at, source
    `,
    [entitlementId, input.operatorId, input.now],
  )
  const entitlement = result.rows[0]

  if (!entitlement) {
    throw new Error('Manual beta revoke did not return an entitlement.')
  }

  return entitlement
}

async function recordAudit(
  client: PoolClient,
  accountId: string,
  previous: EntitlementRow | undefined,
  next: EntitlementRow,
  input: ManualBetaRepositoryInput,
) {
  await client.query(
    `
      insert into nuqora_access.entitlement_audit (
        entitlement_id,
        account_id,
        product_key,
        action,
        operator_id,
        reason,
        previous_tier,
        previous_status,
        previous_expires_at,
        previous_source,
        new_tier,
        new_status,
        new_expires_at,
        new_source,
        created_at
      )
      values (
        $1,
        $2,
        'nuqora-money',
        $3,
        $4,
        $5,
        $6,
        $7,
        $8,
        $9,
        $10,
        $11,
        $12,
        $13,
        $14
      )
    `,
    [
      next.id,
      accountId,
      input.action,
      input.operatorId,
      input.reason,
      previous?.tier ?? null,
      previous?.status ?? null,
      previous?.expires_at ?? null,
      previous?.source ?? null,
      next.tier,
      next.status,
      next.expires_at,
      next.source,
      input.now,
    ],
  )
}

export function createPostgresManualBetaEntitlementRepository({
  connectionString,
  onPoolError = () => undefined,
}: {
  connectionString: string
  onPoolError?: (error: Error) => void
}): ManualBetaEntitlementRepository {
  const pool = new Pool({
    application_name: 'nuqora-money-beta-entitlement-operator',
    connectionString,
    connectionTimeoutMillis: 5_000,
    idleTimeoutMillis: 10_000,
    max: 1,
    maxLifetimeSeconds: 300,
  })

  pool.on('error', onPoolError)

  return {
    async change(input) {
      const client = await pool.connect()

      try {
        await beginShortTransaction(client)
        await client.query(
          'select pg_advisory_xact_lock(hashtextextended($1, 0))',
          [input.emailNormalized],
        )
        const account = await findAccount(client, input.emailNormalized)

        if (!account) {
          await client.query('commit')
          return { kind: 'account-not-found' }
        }

        const previous = await findEntitlement(client, account.id)

        if (previous && isProtectedEntitlement(previous, input.now)) {
          await client.query('commit')
          return {
            entitlement: mapEntitlement(previous),
            kind: 'protected-entitlement',
            source: previous.source,
            userId: account.public_id,
          }
        }

        if (input.action === 'grant') {
          if (!input.expiresAt) {
            throw new Error('Manual beta grant requires an expiry.')
          }

          if (
            previous &&
            shouldSkipGrant(previous, input.expiresAt, input.now)
          ) {
            await client.query('commit')
            return unchanged(account, previous)
          }

          const next = await grantEntitlement(
            client,
            account.id,
            {
              ...input,
              expiresAt: input.expiresAt,
            },
          )
          await recordAudit(client, account.id, previous, next, input)
          await client.query('commit')

          return {
            entitlement: mapEntitlement(next),
            kind: 'changed',
            userId: account.public_id,
          }
        }

        if (
          !previous ||
          previous.source !== 'manual_beta' ||
          !isEffectiveEntitlement(
            previous.status,
            previous.expires_at,
            input.now,
          )
        ) {
          await client.query('commit')
          return unchanged(account, previous)
        }

        const next = await revokeEntitlement(client, previous.id, input)
        await recordAudit(client, account.id, previous, next, input)
        await client.query('commit')

        return {
          entitlement: mapEntitlement(next),
          kind: 'changed',
          userId: account.public_id,
        }
      } catch (error) {
        await rollbackQuietly(client)
        throw error
      } finally {
        client.release()
      }
    },

    async close() {
      await pool.end()
    },
  }
}
