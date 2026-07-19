import { describe, expect, it } from 'vitest'

import { createId } from '@/shared/lib/id'

describe('createId', () => {
  it('uses crypto.randomUUID when it is available', () => {
    const expectedId = '123e4567-e89b-42d3-a456-426614174000'
    const randomUUID: Crypto['randomUUID'] = () => expectedId

    expect(createId({ randomUUID })).toBe(expectedId)
  })

  it('creates an RFC 4122 version 4 UUID when randomUUID is unavailable', () => {
    const fillBytes: Crypto['getRandomValues'] = (bytes) => {
      if (!(bytes instanceof Uint8Array)) {
        throw new TypeError('Expected a Uint8Array.')
      }

      bytes.set(Array.from({ length: 16 }, (_, index) => index))
      return bytes
    }
    expect(createId({ getRandomValues: fillBytes })).toBe('00010203-0405-4607-8809-0a0b0c0d0e0f')
  })
})
