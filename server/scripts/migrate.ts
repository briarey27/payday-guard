import { createHash } from 'node:crypto'
import { readdir, readFile } from 'node:fs/promises'
import path from 'node:path'

import { Pool, type QueryResultRow } from 'pg'
import { z } from 'zod'

interface MigrationRow extends QueryResultRow {
  checksum: string
}

const migrationEnvironmentSchema = z.strictObject({
  DATABASE_URL: z.string().min(1),
})

async function migrate() {
  const environment = migrationEnvironmentSchema.parse({
    DATABASE_URL: process.env.DATABASE_URL,
  })
  const pool = new Pool({
    application_name: 'nuqora-money-access-migrations',
    connectionString: environment.DATABASE_URL,
    connectionTimeoutMillis: 5_000,
    max: 1,
  })
  const client = await pool.connect()

  try {
    await client.query(
      'select pg_advisory_lock(hashtextextended($1, 0))',
      ['nuqora-money-access-migrations'],
    )
    await client.query('create schema if not exists nuqora_access')
    await client.query(`
      create table if not exists nuqora_access.schema_migrations (
        name text primary key,
        checksum text not null,
        applied_at timestamptz not null default now()
      )
    `)

    const migrationsDirectory = path.resolve(
      process.cwd(),
      'server/migrations',
    )
    const migrationNames = (await readdir(migrationsDirectory))
      .filter((name) => name.endsWith('.sql'))
      .sort()

    for (const name of migrationNames) {
      const sql = await readFile(path.join(migrationsDirectory, name), 'utf8')
      const checksum = createHash('sha256').update(sql).digest('hex')
      const existing = await client.query<MigrationRow>(
        `
          select checksum
          from nuqora_access.schema_migrations
          where name = $1
        `,
        [name],
      )

      if (existing.rows[0]) {
        if (existing.rows[0].checksum !== checksum) {
          throw new Error(`Applied migration ${name} has changed.`)
        }

        continue
      }

      await client.query('begin')

      try {
        await client.query("set local statement_timeout = '30s'")
        await client.query(sql)
        await client.query(
          `
            insert into nuqora_access.schema_migrations (name, checksum)
            values ($1, $2)
          `,
          [name, checksum],
        )
        await client.query('commit')
      } catch (error) {
        await client.query('rollback')
        throw error
      }
    }
  } finally {
    try {
      await client.query(
        'select pg_advisory_unlock(hashtextextended($1, 0))',
        ['nuqora-money-access-migrations'],
      )
    } finally {
      client.release()
      await pool.end()
    }
  }
}

migrate().catch(() => {
  process.stderr.write('Access database migration failed.\n')
  process.exitCode = 1
})
