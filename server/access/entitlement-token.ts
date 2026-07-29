import { readFile } from 'node:fs/promises'

import {
  importPKCS8,
  SignJWT,
  type CryptoKey,
  type KeyObject,
} from 'jose'

import type { EntitlementTokenSigner } from './types.js'
import { generateOpaqueToken } from './security.js'

interface EntitlementTokenConfig {
  audience: string
  issuer: string
  keyId: string
  privateKey: CryptoKey | KeyObject
  ttlSeconds: number
}

export function createEntitlementTokenSigner({
  audience,
  issuer,
  keyId,
  privateKey,
  ttlSeconds,
}: EntitlementTokenConfig): EntitlementTokenSigner {
  return {
    async sign({ entitlement, now, userId }) {
      const configuredExpiresAt = new Date(now.getTime() + ttlSeconds * 1_000)
      const expiresAt = entitlement.expiresAt &&
        entitlement.expiresAt < configuredExpiresAt
        ? entitlement.expiresAt
        : configuredExpiresAt

      return new SignJWT({
        entitlementExpiresAt: entitlement.expiresAt?.toISOString() ?? null,
        product: 'nuqora-money',
        status: entitlement.status,
        tier: entitlement.tier,
        version: 1,
      })
        .setProtectedHeader({
          alg: 'EdDSA',
          kid: keyId,
          typ: 'JWT',
        })
        .setAudience(audience)
        .setExpirationTime(Math.floor(expiresAt.getTime() / 1_000))
        .setIssuedAt(Math.floor(now.getTime() / 1_000))
        .setIssuer(issuer)
        .setJti(generateOpaqueToken(18))
        .setSubject(userId)
        .sign(privateKey)
    },
  }
}

export async function loadEntitlementTokenSigner(input: {
  audience: string
  issuer: string
  keyId: string
  privateKeyPath: string
  ttlSeconds: number
}) {
  const privateKeyPem = await readFile(input.privateKeyPath, 'utf8')
  const privateKey = await importPKCS8(privateKeyPem, 'EdDSA')

  return createEntitlementTokenSigner({
    audience: input.audience,
    issuer: input.issuer,
    keyId: input.keyId,
    privateKey,
    ttlSeconds: input.ttlSeconds,
  })
}
