import {
  Pool,
  type PoolClient,
  type QueryResultRow,
} from 'pg'

import type {
  AccessEntitlement,
  AccessRepository,
  CreateEmailCodeInput,
  CreateEmailCodeResult,
  CreateSessionInput,
  StoredAccessSession,
  StoredEmailCode,
} from './types.js'

interface CountRow extends QueryResultRow {
  count: number
}

interface EmailRequestStateRow extends QueryResultRow {
  hourly_count: number
  latest_created_at: Date | null
}

interface CodeIdRow extends QueryResultRow {
  id: string
}

interface StoredCodeRow extends QueryResultRow {
  attempts: number
  code_digest: Buffer
  expires_at: Date
  id: string
}

interface AccountRow extends QueryResultRow {
  email_display: string
  id: string
  public_id: string
}

interface SessionRow extends QueryResultRow {
  email_display: string
  entitlement_expires_at: Date | null
  entitlement_status: AccessEntitlement['status'] | null
  entitlement_tier: AccessEntitlement['tier'] | null
  public_id: string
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

function mapSessionRow(row: SessionRow): StoredAccessSession {
  const entitlement = (
    row.entitlement_status &&
    row.entitlement_tier
  )
    ? {
      expiresAt: row.entitlement_expires_at,
      status: row.entitlement_status,
      tier: row.entitlement_tier,
    }
    : null

  return {
    entitlement,
    user: {
      email: row.email_display,
      id: row.public_id,
    },
  }
}

async function getSessionForAccount(
  client: PoolClient,
  accountId: string,
): Promise<StoredAccessSession> {
  const result = await client.query<SessionRow>(
    `
      select
        account.public_id,
        account.email_display,
        entitlement.tier as entitlement_tier,
        entitlement.status as entitlement_status,
        entitlement.expires_at as entitlement_expires_at
      from nuqora_access.accounts as account
      left join nuqora_access.entitlements as entitlement
        on entitlement.account_id = account.id
        and entitlement.product_key = 'nuqora-money'
      where account.id = $1
        and account.deleted_at is null
    `,
    [accountId],
  )

  const row = result.rows[0]

  if (!row) {
    throw new Error('Created access account could not be reloaded.')
  }

  return mapSessionRow(row)
}

export function createPostgresAccessRepository({
  connectionString,
  max,
  onPoolError = () => undefined,
}: {
  connectionString: string
  max: number
  onPoolError?: (error: Error) => void
}): AccessRepository {
  const pool = new Pool({
    application_name: 'nuqora-money-access-api',
    connectionString,
    connectionTimeoutMillis: 5_000,
    idleTimeoutMillis: 10_000,
    max,
    maxLifetimeSeconds: 300,
  })

  pool.on('error', onPoolError)

  return {
    async createEmailCode(
      input: CreateEmailCodeInput,
    ): Promise<CreateEmailCodeResult> {
      const client = await pool.connect()

      try {
        await beginShortTransaction(client)
        await client.query(
          'select pg_advisory_xact_lock(hashtextextended($1, 0))',
          [input.emailNormalized],
        )

        const ipCountResult = await client.query<CountRow>(
          `
            select count(*)::int as count
            from nuqora_access.email_codes
            where request_fingerprint = $1
              and created_at >= $2
          `,
          [input.requestFingerprint, input.ipWindowSince],
        )

        if ((ipCountResult.rows[0]?.count ?? 0) >= input.ipLimit) {
          await client.query('commit')
          return { kind: 'ip-rate-limited' }
        }

        const emailStateResult = await client.query<EmailRequestStateRow>(
          `
            select
              count(*) filter (where created_at >= $2)::int as hourly_count,
              max(created_at) as latest_created_at
            from nuqora_access.email_codes
            where email_normalized = $1
              and created_at >= least($2, $3)
          `,
          [
            input.emailNormalized,
            input.emailWindowSince,
            input.cooldownSince,
          ],
        )
        const emailState = emailStateResult.rows[0]
        const withinCooldown = Boolean(
          emailState?.latest_created_at &&
          emailState.latest_created_at >= input.cooldownSince,
        )

        if (
          withinCooldown ||
          (emailState?.hourly_count ?? 0) >= input.emailLimit
        ) {
          await client.query('commit')
          return { kind: 'suppressed' }
        }

        await client.query(
          `
            update nuqora_access.email_codes
            set consumed_at = $2
            where email_normalized = $1
              and consumed_at is null
          `,
          [input.emailNormalized, input.now],
        )
        const insertResult = await client.query<CodeIdRow>(
          `
            insert into nuqora_access.email_codes (
              code_digest,
              email_normalized,
              expires_at,
              request_fingerprint,
              created_at
            )
            values ($1, $2, $3, $4, $5)
            returning id::text
          `,
          [
            input.codeDigest,
            input.emailNormalized,
            input.expiresAt,
            input.requestFingerprint,
            input.now,
          ],
        )
        const codeId = insertResult.rows[0]?.id

        if (!codeId) {
          throw new Error('Email code insert did not return an id.')
        }

        await client.query('commit')
        return { codeId, kind: 'created' }
      } catch (error) {
        await rollbackQuietly(client)
        throw error
      } finally {
        client.release()
      }
    },

    async getActiveEmailCode(emailNormalized, now, maxAttempts) {
      const result = await pool.query<StoredCodeRow>(
        `
          select
            id::text,
            code_digest,
            attempts,
            expires_at
          from nuqora_access.email_codes
          where email_normalized = $1
            and consumed_at is null
            and expires_at > $2
            and attempts < $3
          order by created_at desc
          limit 1
        `,
        [emailNormalized, now, maxAttempts],
      )
      const row = result.rows[0]

      return row
        ? {
          attempts: row.attempts,
          codeDigest: row.code_digest,
          expiresAt: row.expires_at,
          id: row.id,
        } satisfies StoredEmailCode
        : null
    },

    async incrementEmailCodeAttempts(codeId, now, maxAttempts) {
      await pool.query(
        `
          update nuqora_access.email_codes
          set
            attempts = attempts + 1,
            consumed_at = case
              when attempts + 1 >= $3 then $2
              else consumed_at
            end
          where id = $1
            and consumed_at is null
        `,
        [codeId, now, maxAttempts],
      )
    },

    async invalidateEmailCode(codeId, now) {
      await pool.query(
        `
          update nuqora_access.email_codes
          set consumed_at = $2
          where id = $1
            and consumed_at is null
        `,
        [codeId, now],
      )
    },

    async consumeCodeAndCreateSession(input: CreateSessionInput) {
      const client = await pool.connect()

      try {
        await beginShortTransaction(client)
        const consumeResult = await client.query<CodeIdRow>(
          `
            update nuqora_access.email_codes
            set consumed_at = $2
            where id = $1
              and consumed_at is null
              and expires_at > $2
            returning id::text
          `,
          [input.codeId, input.now],
        )

        if (!consumeResult.rows[0]) {
          await client.query('rollback')
          return null
        }

        const accountResult = await client.query<AccountRow>(
          `
            insert into nuqora_access.accounts (
              public_id,
              email_normalized,
              email_display,
              verified_at,
              created_at,
              updated_at
            )
            values ($1, $2, $3, $4, $4, $4)
            on conflict (email_normalized)
            do update set
              email_display = excluded.email_display,
              verified_at = excluded.verified_at,
              updated_at = excluded.updated_at
            returning id::text, public_id, email_display
          `,
          [
            input.publicUserId,
            input.emailNormalized,
            input.emailDisplay,
            input.now,
          ],
        )
        const account = accountResult.rows[0]

        if (!account) {
          throw new Error('Access account upsert did not return a row.')
        }

        await client.query(
          `
            insert into nuqora_access.sessions (
              account_id,
              token_digest,
              expires_at,
              created_at
            )
            values ($1, $2, $3, $4)
          `,
          [
            account.id,
            input.sessionDigest,
            input.sessionExpiresAt,
            input.now,
          ],
        )
        const session = await getSessionForAccount(client, account.id)

        await client.query('commit')
        return session
      } catch (error) {
        await rollbackQuietly(client)
        throw error
      } finally {
        client.release()
      }
    },

    async getSession(sessionDigest, now) {
      const result = await pool.query<SessionRow>(
        `
          select
            account.public_id,
            account.email_display,
            entitlement.tier as entitlement_tier,
            entitlement.status as entitlement_status,
            entitlement.expires_at as entitlement_expires_at
          from nuqora_access.sessions as session
          join nuqora_access.accounts as account
            on account.id = session.account_id
          left join nuqora_access.entitlements as entitlement
            on entitlement.account_id = account.id
            and entitlement.product_key = 'nuqora-money'
          where session.token_digest = $1
            and session.revoked_at is null
            and session.expires_at > $2
            and account.deleted_at is null
          limit 1
        `,
        [sessionDigest, now],
      )
      const row = result.rows[0]

      return row ? mapSessionRow(row) : null
    },

    async revokeSession(sessionDigest, now) {
      await pool.query(
        `
          update nuqora_access.sessions
          set revoked_at = $2
          where token_digest = $1
            and revoked_at is null
        `,
        [sessionDigest, now],
      )
    },

    async ping() {
      await pool.query('select 1')
    },

    async close() {
      await pool.end()
    },
  }
}
