export type AccessServiceErrorCode =
  | 'email_unavailable'
  | 'invalid_code'
  | 'not_authenticated'
  | 'rate_limited'

export class AccessServiceError extends Error {
  readonly code: AccessServiceErrorCode
  readonly statusCode: number

  constructor(code: AccessServiceErrorCode, statusCode: number) {
    super(code)
    this.name = 'AccessServiceError'
    this.code = code
    this.statusCode = statusCode
  }
}
