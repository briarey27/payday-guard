// @vitest-environment node

import {
  generateKeyPair,
  jwtVerify,
} from 'jose'
import { describe, expect, it } from 'vitest'

import { createEntitlementTokenSigner } from './entitlement-token.js'

describe('entitlement token signer', () => {
  it('issues an Ed25519 token with constrained product and identity claims', async () => {
    const { privateKey, publicKey } = await generateKeyPair('EdDSA')
    const signer = createEntitlementTokenSigner({
      audience: 'nuqora-money-pwa',
      issuer: 'https://api.nuqora.app',
      keyId: 'test-key',
      privateKey,
      ttlSeconds: 604_800,
    })
    const token = await signer.sign({
      entitlement: {
        expiresAt: new Date('2026-09-01T00:00:00.000Z'),
        status: 'active',
        tier: 'full',
      },
      now: new Date('2026-07-29T12:00:00.000Z'),
      userId: 'user-public-id',
    })
    const verified = await jwtVerify(token, publicKey, {
      algorithms: ['EdDSA'],
      audience: 'nuqora-money-pwa',
      currentDate: new Date('2026-07-29T12:00:01.000Z'),
      issuer: 'https://api.nuqora.app',
    })

    expect(verified.protectedHeader).toMatchObject({
      alg: 'EdDSA',
      kid: 'test-key',
      typ: 'JWT',
    })
    expect(verified.payload).toMatchObject({
      entitlementExpiresAt: '2026-09-01T00:00:00.000Z',
      product: 'nuqora-money',
      status: 'active',
      sub: 'user-public-id',
      tier: 'full',
      version: 1,
    })
  })
})
