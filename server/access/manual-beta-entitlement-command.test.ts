// @vitest-environment node

import { describe, expect, it } from 'vitest'

import { parseManualBetaCliCommand } from './manual-beta-entitlement-command.js'

describe('manual beta entitlement CLI parser', () => {
  it('parses a time-bounded grant', () => {
    expect(parseManualBetaCliCommand([
      'grant',
      '--email',
      'alex@example.com',
      '--expires-at',
      '2026-09-01T00:00:00Z',
      '--reason',
      'Approved beta tester',
    ])).toEqual({
      email: 'alex@example.com',
      expiresAt: new Date('2026-09-01T00:00:00.000Z'),
      kind: 'grant',
      reason: 'Approved beta tester',
    })
  })

  it('parses a revoke without an expiry', () => {
    expect(parseManualBetaCliCommand([
      'revoke',
      '--email',
      'alex@example.com',
      '--reason',
      'Tester asked to leave',
    ])).toEqual({
      email: 'alex@example.com',
      kind: 'revoke',
      reason: 'Tester asked to leave',
    })
  })

  it('requires an explicit grant expiry', () => {
    expect(() => parseManualBetaCliCommand([
      'grant',
      '--email',
      'alex@example.com',
      '--reason',
      'Approved beta tester',
    ])).toThrow('Missing required option --expires-at')
  })

  it('rejects grant-only options for revoke', () => {
    expect(() => parseManualBetaCliCommand([
      'revoke',
      '--email',
      'alex@example.com',
      '--expires-at',
      '2026-09-01T00:00:00Z',
      '--reason',
      'Tester asked to leave',
    ])).toThrow('--expires-at is valid only for grant')
  })
})
