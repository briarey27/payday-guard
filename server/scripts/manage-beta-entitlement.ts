import { z } from 'zod'

import {
  MANUAL_BETA_HELP,
  parseManualBetaCliCommand,
} from '../access/manual-beta-entitlement-command.js'
import { ManualBetaEntitlementService } from '../access/manual-beta-entitlement.js'
import { createPostgresManualBetaEntitlementRepository } from '../access/postgres-manual-beta-entitlement-repository.js'

const environmentSchema = z.strictObject({
  BETA_OPERATOR_ID: z.string().trim().min(2).max(120),
  ENTITLEMENT_ADMIN_DATABASE_URL: z.string().regex(/^postgres(?:ql)?:\/\//),
})

function describeResult(
  action: 'grant' | 'revoke',
  result: Awaited<
    ReturnType<ManualBetaEntitlementService['grant']>
  >,
) {
  if (result.kind === 'account-not-found') {
    return {
      exitCode: 2,
      message: 'No verified Nuqora account exists for that email.',
    }
  }

  if (result.kind === 'protected-entitlement') {
    return {
      exitCode: 2,
      message: `Account ${result.userId} has protected ${result.source} access; no change was made.`,
    }
  }

  if (result.kind === 'unchanged') {
    return {
      exitCode: 0,
      message: `Account ${result.userId} already needs no ${action} change.`,
    }
  }

  const expiry = result.entitlement.expiresAt?.toISOString() ?? 'none'
  return {
    exitCode: 0,
    message: action === 'grant'
      ? `Full beta access granted to account ${result.userId} until ${expiry}.`
      : `Full beta access revoked for account ${result.userId}.`,
  }
}

async function run() {
  const command = parseManualBetaCliCommand(process.argv.slice(2))

  if (command.kind === 'help') {
    process.stdout.write(MANUAL_BETA_HELP)
    return
  }

  const environment = environmentSchema.parse({
    BETA_OPERATOR_ID: process.env.BETA_OPERATOR_ID,
    ENTITLEMENT_ADMIN_DATABASE_URL:
      process.env.ENTITLEMENT_ADMIN_DATABASE_URL,
  })
  const repository = createPostgresManualBetaEntitlementRepository({
    connectionString: environment.ENTITLEMENT_ADMIN_DATABASE_URL,
  })
  const service = new ManualBetaEntitlementService(repository)

  try {
    const result = command.kind === 'grant'
      ? await service.grant({
        email: command.email,
        expiresAt: command.expiresAt,
        operatorId: environment.BETA_OPERATOR_ID,
        reason: command.reason,
      })
      : await service.revoke({
        email: command.email,
        operatorId: environment.BETA_OPERATOR_ID,
        reason: command.reason,
      })
    const description = describeResult(command.kind, result)

    process.stdout.write(`${description.message}\n`)
    process.exitCode = description.exitCode
  } finally {
    await repository.close()
  }
}

run().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : 'Unknown error.'

  process.stderr.write(`Beta entitlement command failed: ${message}\n`)
  process.exitCode = 1
})
