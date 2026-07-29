// @vitest-environment node

import { afterAll, describe, expect, it } from 'vitest'

import { createPostgresAccessRepository } from './postgres-access-repository.js'

const databaseUrl = process.env.TEST_DATABASE_URL
const describeWithDatabase = databaseUrl ? describe : describe.skip

describeWithDatabase('PostgresAccessRepository integration', () => {
  const repository = createPostgresAccessRepository({
    connectionString: databaseUrl ?? '',
    max: 2,
  })
  const now = new Date('2026-07-29T12:00:00.000Z')
  const codeDigest = Buffer.alloc(32, 1)
  const requestFingerprint = Buffer.alloc(32, 2)
  const sessionDigest = Buffer.alloc(32, 3)

  afterAll(async () => {
    await repository.close()
  })

  it('persists a single-use code and creates a restorable session', async () => {
    const createResult = await repository.createEmailCode({
      codeDigest,
      cooldownSince: new Date('2026-07-29T11:59:00.000Z'),
      emailLimit: 5,
      emailNormalized: 'alex@example.com',
      emailWindowSince: new Date('2026-07-29T11:00:00.000Z'),
      expiresAt: new Date('2026-07-29T12:10:00.000Z'),
      ipLimit: 20,
      ipWindowSince: new Date('2026-07-29T11:00:00.000Z'),
      now,
      requestFingerprint,
    })

    expect(createResult.kind).toBe('created')
    if (createResult.kind !== 'created') {
      return
    }

    await expect(
      repository.getActiveEmailCode('alex@example.com', now, 5),
    ).resolves.toMatchObject({
      attempts: 0,
      codeDigest,
      id: createResult.codeId,
    })

    const session = await repository.consumeCodeAndCreateSession({
      codeId: createResult.codeId,
      emailDisplay: 'alex@example.com',
      emailNormalized: 'alex@example.com',
      now,
      publicUserId: 'integration-public-user-id',
      sessionDigest,
      sessionExpiresAt: new Date('2026-08-28T12:00:00.000Z'),
    })

    expect(session).toEqual({
      entitlement: null,
      user: {
        email: 'alex@example.com',
        id: 'integration-public-user-id',
      },
    })
    await expect(repository.getSession(sessionDigest, now)).resolves.toEqual(session)
    await expect(
      repository.consumeCodeAndCreateSession({
        codeId: createResult.codeId,
        emailDisplay: 'alex@example.com',
        emailNormalized: 'alex@example.com',
        now,
        publicUserId: 'another-user-id-that-is-long-enough',
        sessionDigest: Buffer.alloc(32, 4),
        sessionExpiresAt: new Date('2026-08-28T12:00:00.000Z'),
      }),
    ).resolves.toBeNull()
  })
})
