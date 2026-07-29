import {
  createHmac,
  randomBytes,
  randomInt,
  timingSafeEqual,
} from 'node:crypto'

export function normalizeEmail(email: string) {
  return email.trim().normalize('NFKC').toLowerCase()
}

export function generateEmailCode() {
  return randomInt(0, 1_000_000).toString().padStart(6, '0')
}

export function generateOpaqueToken(byteLength = 32) {
  return randomBytes(byteLength).toString('base64url')
}

export class SecretDigester {
  readonly #secret: Buffer

  constructor(secret: Buffer) {
    if (secret.byteLength < 32) {
      throw new Error('AUTH_HMAC_SECRET must contain at least 32 random bytes.')
    }

    this.#secret = secret
  }

  digest(purpose: string, value: string) {
    return createHmac('sha256', this.#secret)
      .update(purpose)
      .update('\0')
      .update(value)
      .digest()
  }

  matches(expected: Buffer, actual: Buffer) {
    return (
      expected.byteLength === actual.byteLength &&
      timingSafeEqual(expected, actual)
    )
  }
}
