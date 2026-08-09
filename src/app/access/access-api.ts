import { z } from 'zod'

const ACCESS_API_BASE_URL = import.meta.env.VITE_ACCESS_API_URL?.trim() ?? ''

const accessUserSchema = z.strictObject({
  email: z.email(),
  id: z.string().min(1),
})

const accessEntitlementSchema = z.strictObject({
  expiresAt: z.iso.datetime().nullable(),
  status: z.enum(['active', 'grace', 'expired', 'revoked']),
  tier: z.enum(['free', 'full']),
})

export const accessSessionSchema = z.strictObject({
  entitlement: accessEntitlementSchema.nullable(),
  entitlementToken: z.string().min(1).nullable().optional(),
  user: accessUserSchema.nullable(),
}).superRefine((session, context) => {
  if (!session.user && session.entitlement) {
    context.addIssue({
      code: 'custom',
      message: 'Anonymous sessions cannot contain an entitlement.',
      path: ['entitlement'],
    })
  }
})

export type AccessSession = z.infer<typeof accessSessionSchema>

export interface AccessApiClient {
  getSession: () => Promise<AccessSession>
  requestEmailCode: (email: string) => Promise<void>
  requestPlusBetaAccess: () => Promise<void>
  signOut: () => Promise<void>
  verifyEmailCode: (email: string, code: string) => Promise<AccessSession>
}

export type AccessApiErrorCode =
  | 'http_error'
  | 'invalid_response'
  | 'network_error'

export class AccessApiError extends Error {
  readonly code: AccessApiErrorCode
  readonly status: number | null

  constructor(code: AccessApiErrorCode, status: number | null = null) {
    super(code)
    this.name = 'AccessApiError'
    this.code = code
    this.status = status
  }
}

const ANONYMOUS_SESSION: AccessSession = {
  entitlement: null,
  user: null,
}

function normalizeBaseUrl(baseUrl: string) {
  const normalized = baseUrl.trim().replace(/\/+$/, '')

  if (!normalized) {
    throw new Error('Access API base URL is required.')
  }

  return normalized
}

function createJsonRequest(body?: unknown): RequestInit {
  return {
    body: body === undefined ? undefined : JSON.stringify(body),
    credentials: 'include',
    headers: {
      Accept: 'application/json',
      ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
    },
  }
}

async function fetchAccess(
  fetchImpl: typeof fetch,
  url: string,
  init: RequestInit,
) {
  try {
    return await fetchImpl(url, init)
  } catch {
    throw new AccessApiError('network_error')
  }
}

function assertOk(response: Response) {
  if (!response.ok) {
    throw new AccessApiError('http_error', response.status)
  }
}

async function parseSession(response: Response) {
  let body: unknown

  try {
    body = await response.json()
  } catch {
    throw new AccessApiError('invalid_response', response.status)
  }

  const parsed = accessSessionSchema.safeParse(body)

  if (!parsed.success) {
    throw new AccessApiError('invalid_response', response.status)
  }

  return parsed.data
}

async function parseVerifiedSession(response: Response) {
  const session = await parseSession(response)

  if (!session.user) {
    throw new AccessApiError('invalid_response', response.status)
  }

  return session
}

export function createAccessApiClient({
  baseUrl,
  fetchImpl = fetch,
}: {
  baseUrl: string
  fetchImpl?: typeof fetch
}): AccessApiClient {
  const normalizedBaseUrl = normalizeBaseUrl(baseUrl)

  return {
    async getSession() {
      const response = await fetchAccess(
        fetchImpl,
        `${normalizedBaseUrl}/v1/auth/session`,
        {
          ...createJsonRequest(),
          method: 'GET',
        },
      )

      if (response.status === 401) {
        return ANONYMOUS_SESSION
      }

      assertOk(response)
      return parseSession(response)
    },

    async requestEmailCode(email) {
      const response = await fetchAccess(
        fetchImpl,
        `${normalizedBaseUrl}/v1/auth/email/code`,
        {
          ...createJsonRequest({ email: email.trim() }),
          method: 'POST',
        },
      )

      assertOk(response)
    },

    async requestPlusBetaAccess() {
      const response = await fetchAccess(
        fetchImpl,
        `${normalizedBaseUrl}/v1/access/plus-beta-request`,
        {
          ...createJsonRequest(),
          method: 'POST',
        },
      )

      assertOk(response)
    },

    async signOut() {
      const response = await fetchAccess(
        fetchImpl,
        `${normalizedBaseUrl}/v1/auth/sign-out`,
        {
          ...createJsonRequest(),
          method: 'POST',
        },
      )

      assertOk(response)
    },

    async verifyEmailCode(email, code) {
      const response = await fetchAccess(
        fetchImpl,
        `${normalizedBaseUrl}/v1/auth/email/verify`,
        {
          ...createJsonRequest({
            code: code.trim(),
            email: email.trim(),
          }),
          method: 'POST',
        },
      )

      assertOk(response)
      return parseVerifiedSession(response)
    },
  }
}

export function getConfiguredAccessApiClient() {
  return ACCESS_API_BASE_URL
    ? createAccessApiClient({ baseUrl: ACCESS_API_BASE_URL })
    : null
}
