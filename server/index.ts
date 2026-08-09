import { buildAccessServer } from './app.js'
import { AccessService } from './access/access-service.js'
import {
  createConsoleAccessEmailSender,
  createSmtpAccessEmailSender,
} from './access/email-sender.js'
import { loadEntitlementTokenSigner } from './access/entitlement-token.js'
import { createPostgresAccessRepository } from './access/postgres-access-repository.js'
import { SecretDigester } from './access/security.js'
import { loadServerConfig } from './config.js'

async function start() {
  const config = loadServerConfig()
  const repository = createPostgresAccessRepository({
    connectionString: config.databaseUrl,
    max: config.databasePoolMax,
    onPoolError: () => {
      process.stderr.write('PostgreSQL replaced an unavailable idle connection.\n')
    },
  })
  const emailSender = config.email.mode === 'smtp'
    ? createSmtpAccessEmailSender(config.email)
    : createConsoleAccessEmailSender()
  const tokenSigner = await loadEntitlementTokenSigner({
    audience: config.entitlement.audience,
    issuer: config.entitlement.issuer,
    keyId: config.entitlement.keyId,
    privateKeyPath: config.entitlement.privateKeyPath,
    ttlSeconds: config.entitlement.ttlSeconds,
  })
  const accessService = new AccessService({
    otp: config.otp,
    sessionTtlSeconds: config.sessionTtlSeconds,
  }, {
    emailSender,
    repository,
    secretDigester: new SecretDigester(config.authHmacSecret),
    tokenSigner,
  })
  const app = buildAccessServer(config, accessService)

  await accessService.checkHealth()
  await accessService.verifyEmailDelivery()
  await app.listen({
    host: config.host,
    port: config.port,
  })

  let closing = false
  const close = async () => {
    if (closing) {
      return
    }

    closing = true
    await app.close()
  }

  process.once('SIGINT', () => {
    void close()
  })
  process.once('SIGTERM', () => {
    void close()
  })
}

start().catch(() => {
  process.stderr.write(
    'Nuqora access API failed to start. Check its configuration and service dependencies.\n',
  )
  process.exitCode = 1
})
