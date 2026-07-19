type CryptoLike = Partial<Pick<Crypto, 'getRandomValues' | 'randomUUID'>>

function randomBytes(cryptoSource?: CryptoLike) {
  const bytes = new Uint8Array(16)

  if (cryptoSource?.getRandomValues) {
    cryptoSource.getRandomValues(bytes)
    return bytes
  }

  for (let index = 0; index < bytes.length; index += 1) {
    bytes[index] = Math.floor(Math.random() * 256)
  }

  return bytes
}

export function createId(cryptoSource: CryptoLike | undefined = globalThis.crypto) {
  if (cryptoSource?.randomUUID) {
    return cryptoSource.randomUUID()
  }

  const bytes = randomBytes(cryptoSource)
  bytes[6] = (bytes[6] & 0x0f) | 0x40
  bytes[8] = (bytes[8] & 0x3f) | 0x80

  const hex = Array.from(bytes, (value) => value.toString(16).padStart(2, '0'))

  return [
    hex.slice(0, 4).join(''),
    hex.slice(4, 6).join(''),
    hex.slice(6, 8).join(''),
    hex.slice(8, 10).join(''),
    hex.slice(10, 16).join(''),
  ].join('-')
}
