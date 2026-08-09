import cookie from '@fastify/cookie'
import cors from '@fastify/cors'
import helmet from '@fastify/helmet'
import rateLimit from '@fastify/rate-limit'
import Fastify, {
  type FastifyError,
  type FastifyRequest,
  LogController,
} from 'fastify'

import type { ServerConfig } from './config.js'
import type { AccessService } from './access/access-service.js'
import { AccessServiceError } from './access/errors.js'

const emailBodySchema = {
  additionalProperties: false,
  properties: {
    email: {
      format: 'email',
      maxLength: 320,
      minLength: 3,
      type: 'string',
    },
  },
  required: ['email'],
  type: 'object',
} as const

const verifyBodySchema = {
  additionalProperties: false,
  properties: {
    code: {
      pattern: '^\\d{6}$',
      type: 'string',
    },
    email: {
      format: 'email',
      maxLength: 320,
      minLength: 3,
      type: 'string',
    },
  },
  required: ['code', 'email'],
  type: 'object',
} as const

function isStateChangingRequest(request: FastifyRequest) {
  return ['DELETE', 'PATCH', 'POST', 'PUT'].includes(request.method)
}

function errorBody(code: string) {
  return {
    error: { code },
  }
}

export function buildAccessServer(
  config: ServerConfig,
  accessService: AccessService,
) {
  const app = Fastify({
    bodyLimit: 4 * 1_024,
    logController: new LogController({
      disableRequestLogging: true,
    }),
    logger: config.logger
      ? {
        level: 'info',
        redact: [
          'req.headers.authorization',
          'req.headers.cookie',
          'request.headers.authorization',
          'request.headers.cookie',
        ],
      }
      : false,
    trustProxy: config.trustProxy,
  })
  const cookieOptions = {
    httpOnly: true,
    path: '/',
    sameSite: 'lax' as const,
    secure: config.cookieSecure,
  }

  void app.register(helmet, {
    contentSecurityPolicy: false,
  })
  void app.register(cookie)
  void app.register(cors, {
    allowedHeaders: ['Content-Type'],
    credentials: true,
    maxAge: 600,
    methods: ['GET', 'POST', 'OPTIONS'],
    origin: config.appOrigin,
    strictPreflight: true,
  })
  void app.register(rateLimit, {
    errorResponseBuilder: () => errorBody('rate_limited'),
    global: false,
    max: 100,
    timeWindow: '1 minute',
  })

  app.addHook('onRequest', async (request, reply) => {
    if (
      isStateChangingRequest(request) &&
      request.headers.origin !== config.appOrigin
    ) {
      await reply.code(403).send(errorBody('origin_not_allowed'))
    }
  })

  app.addHook('onClose', async () => {
    await accessService.close()
  })

  app.get('/health/live', {
    config: { rateLimit: false },
  }, async () => ({ status: 'ok' }))

  app.get('/health/ready', {
    config: { rateLimit: false },
  }, async (_request, reply) => {
    try {
      await accessService.checkHealth()
      return { status: 'ok' }
    } catch {
      return reply.code(503).send({ status: 'unavailable' })
    }
  })

  app.post<{
    Body: { email: string }
  }>('/v1/auth/email/code', {
    config: {
      rateLimit: {
        groupId: 'request-email-code',
        max: 10,
        timeWindow: '1 minute',
      },
    },
    schema: {
      body: emailBodySchema,
    },
  }, async (request, reply) => {
    await accessService.requestEmailCode(request.body.email, request.ip)
    return reply.code(202).send()
  })

  app.post<{
    Body: { code: string; email: string }
  }>('/v1/auth/email/verify', {
    config: {
      rateLimit: {
        groupId: 'verify-email-code',
        max: 20,
        timeWindow: '10 minutes',
      },
    },
    schema: {
      body: verifyBodySchema,
    },
  }, async (request, reply) => {
    const result = await accessService.verifyEmailCode(
      request.body.email,
      request.body.code,
    )

    reply.setCookie(config.cookieName, result.sessionToken, {
      ...cookieOptions,
      maxAge: config.sessionTtlSeconds,
    })
    return result.response
  })

  app.get('/v1/auth/session', {
    config: {
      rateLimit: {
        groupId: 'access-session',
        max: 120,
        timeWindow: '1 minute',
      },
    },
  }, async (request, reply) => {
    const sessionToken = request.cookies[config.cookieName]

    if (!sessionToken) {
      return reply.code(401).send(errorBody('not_authenticated'))
    }

    const session = await accessService.getSession(sessionToken)

    if (!session) {
      reply.clearCookie(config.cookieName, cookieOptions)
      return reply.code(401).send(errorBody('not_authenticated'))
    }

    return session
  })

  app.post('/v1/access/plus-beta-request', {
    config: {
      rateLimit: {
        groupId: 'plus-beta-request',
        max: 3,
        timeWindow: '1 hour',
      },
    },
  }, async (request, reply) => {
    const sessionToken = request.cookies[config.cookieName]

    if (!sessionToken) {
      return reply.code(401).send(errorBody('not_authenticated'))
    }

    await accessService.requestPlusBetaAccess(sessionToken)
    return reply.code(202).send()
  })

  app.post('/v1/auth/sign-out', {
    config: {
      rateLimit: {
        groupId: 'sign-out',
        max: 30,
        timeWindow: '1 minute',
      },
    },
  }, async (request, reply) => {
    const sessionToken = request.cookies[config.cookieName]

    if (sessionToken) {
      await accessService.signOut(sessionToken)
    }

    reply.clearCookie(config.cookieName, cookieOptions)
    return reply.code(204).send()
  })

  app.setErrorHandler((
    error: FastifyError,
    request,
    reply,
  ) => {
    if (error instanceof AccessServiceError) {
      return reply.code(error.statusCode).send(errorBody(error.code))
    }

    if (error.validation) {
      return reply.code(400).send(errorBody('invalid_request'))
    }

    request.log.error({
      err: error,
      requestId: request.id,
      route: request.routeOptions.url,
    }, 'access request failed')

    return reply.code(500).send(errorBody('internal_error'))
  })

  return app
}
