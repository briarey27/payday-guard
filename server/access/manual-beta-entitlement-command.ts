import { parseArgs } from 'node:util'

import { z } from 'zod'

export type ManualBetaCliCommand =
  | { kind: 'help' }
  | {
    email: string
    expiresAt: Date
    kind: 'grant'
    reason: string
  }
  | {
    email: string
    kind: 'revoke'
    reason: string
  }

const instantSchema = z.iso.datetime({ offset: true })

function requiredOption(
  value: string | undefined,
  name: string,
) {
  if (!value) {
    throw new Error(`Missing required option --${name}.`)
  }

  return value
}

export function parseManualBetaCliCommand(
  args: string[],
): ManualBetaCliCommand {
  const { positionals, values } = parseArgs({
    allowPositionals: true,
    args,
    options: {
      email: { type: 'string' },
      'expires-at': { type: 'string' },
      help: { short: 'h', type: 'boolean' },
      reason: { type: 'string' },
    },
    strict: true,
  })

  if (values.help) {
    return { kind: 'help' }
  }

  if (positionals.length !== 1) {
    throw new Error('Expected exactly one command: grant or revoke.')
  }

  const [kind] = positionals
  const email = requiredOption(values.email, 'email')
  const reason = requiredOption(values.reason, 'reason')

  if (kind === 'grant') {
    const expiresAtValue = requiredOption(
      values['expires-at'],
      'expires-at',
    )
    const expiresAt = new Date(instantSchema.parse(expiresAtValue))

    return {
      email,
      expiresAt,
      kind,
      reason,
    }
  }

  if (kind === 'revoke') {
    if (values['expires-at']) {
      throw new Error('--expires-at is valid only for grant.')
    }

    return {
      email,
      kind,
      reason,
    }
  }

  throw new Error(`Unknown command: ${kind ?? ''}.`)
}

export const MANUAL_BETA_HELP = `Usage:
  pnpm server:beta:dev grant --email <address> --expires-at <ISO instant> --reason <text>
  pnpm server:beta:dev revoke --email <address> --reason <text>

Production:
  pnpm server:beta grant --email <address> --expires-at <ISO instant> --reason <text>
  pnpm server:beta revoke --email <address> --reason <text>

Required environment:
  ENTITLEMENT_ADMIN_DATABASE_URL
  BETA_OPERATOR_ID
`
