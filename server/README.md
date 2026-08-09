# Nuqora Money Access API

The access API is a separate Node.js process. It authenticates an email address
and returns entitlement state. It does not accept or store balances, events,
expenses, goals, check-ins, corrections, notes, backups, or other financial
workspace data.

## Runtime

- Node.js 24 LTS
- Fastify 5
- PostgreSQL
- SMTP through Nodemailer
- Ed25519 entitlement JWTs through `jose`

Use the latest patched Node.js 24 release. Do not run this service on an
end-of-life Node release.

## Security model

- OTP values are generated with `crypto.randomInt`.
- PostgreSQL stores only HMAC-SHA-256 digests of OTP and session values.
- Codes expire, are single-use, have a maximum attempt count, and are protected
  by email cooldown plus IP and route rate limits.
- Code-request responses do not disclose whether an account exists.
- Sessions use a random opaque token in a host-only `__Host-` cookie with
  `Secure`, `HttpOnly`, `SameSite=Lax`, and `Path=/`.
- State-changing routes require the exact configured PWA `Origin`.
- Credentialed CORS allows only the exact PWA origin.
- Full is derived from the server-side entitlement row. Authentication alone
  creates an authenticated Free session.
- Manual beta access is changed only by an SSH-run operator command. There is
  no public entitlement-admin HTTP route or browser-held operator secret.
- A verified Free account can send a rate-limited Plus beta request. The
  authenticated route emails the configured operator inbox but cannot change
  entitlement state.
- Every manual entitlement mutation and its reason is appended to an audit
  table in the same transaction as the entitlement change.
- Full entitlement tokens use Ed25519, an algorithm allow-list, a key ID,
  issuer, audience, subject, JWT ID, issued-at time, and expiry.
- Raw IP addresses are not stored in the access tables. Rate-limit
  fingerprints use a purpose-separated HMAC.
- Production refuses console email delivery, non-HTTPS public origins, and a
  session cookie without the `__Host-` prefix.

The reverse proxy and SMTP provider may have their own IP and email logs. Their
retention and access policies must be reviewed separately.

## Local preparation

Install Node.js 24 and dependencies:

```bash
nvm use
pnpm install
```

Create a PostgreSQL database and a migration role. Apply migrations with a
`DATABASE_URL` that can create the `nuqora_access` schema:

```bash
pnpm server:migrate:dev
```

Production deploys should build first and run:

```bash
pnpm server:build
pnpm server:migrate
pnpm server:start
```

The compiled migration runner still reads versioned SQL files from
`server/migrations`, so that directory must be included in the release.

## Secrets and signing keys

Generate the HMAC secret:

```bash
openssl rand -base64 48
```

Generate an Ed25519 key pair outside the repository:

```bash
openssl genpkey -algorithm ED25519 -out entitlement-private.pem
openssl pkey -in entitlement-private.pem -pubout -out entitlement-public.pem
chmod 600 entitlement-private.pem
```

Set `ENTITLEMENT_PRIVATE_KEY_PATH` to the private-key path. The PWA will need
the public key only when offline entitlement verification is implemented.
Never place the private key, SMTP password, database password, or HMAC secret
in a `VITE_*` variable.

## Database privileges

Use separate migration, runtime API, and entitlement-operator roles. The
runtime role needs:

- `CONNECT` on the access database;
- `USAGE` on schema `nuqora_access`;
- `SELECT`, `INSERT`, and `UPDATE` on `accounts`, `email_codes`, and `sessions`;
- `SELECT` on `entitlements`;
- `USAGE` and `SELECT` on the identity sequences for accounts, codes, and
  sessions.

It does not need schema ownership, table creation, entitlement mutation,
deletion, or access to `entitlement_audit` or `schema_migrations`.

The operator role used by `ENTITLEMENT_ADMIN_DATABASE_URL` needs only:

- `CONNECT` on the access database;
- `USAGE` on schema `nuqora_access`;
- `SELECT` on `accounts`;
- `SELECT`, `INSERT`, and `UPDATE` on `entitlements`;
- `INSERT` on `entitlement_audit`;
- `USAGE` and `SELECT` on the `entitlements` and `entitlement_audit` identity
  sequences.

It does not need access to email codes or sessions. Keep its connection string
out of the API process environment. An independent audit/read-only role may
receive `SELECT` on `entitlement_audit`; the mutation role does not need it.
Revoke default `PUBLIC` privileges and do not use a PostgreSQL superuser for
either application role.

The application uses a bounded `pg` pool. PgBouncer transaction pooling can be
added when multiple processes or services share PostgreSQL.

## Manual beta Full access

The account must first complete email-code verification and submit the Plus beta
request in Settings. A successful request sends the verified account email,
opaque user id, and timestamp to `PLUS_BETA_REQUEST_TO`; when that variable is
empty, the API uses `SMTP_USER`. The request is a notification only.

The grant command searches only verified, non-deleted accounts and requires an
explicit future expiry and an audit reason.

Copy `.env.operator.example` to a protected file outside the repository, set
mode `600`, and load it only in the SSH operator shell. For a development
checkout:

```bash
pnpm server:beta:dev grant \
  --email tester@example.com \
  --expires-at 2026-09-01T00:00:00Z \
  --reason "Approved beta tester"
```

For a built production release:

```bash
pnpm server:beta grant \
  --email tester@example.com \
  --expires-at 2026-09-01T00:00:00Z \
  --reason "Approved beta tester"
```

To remove a manual beta grant:

```bash
pnpm server:beta revoke \
  --email tester@example.com \
  --reason "Beta access ended"
```

The command does not print the email after lookup. Repeating a grant with the
same or an earlier expiry is a no-op; a later expiry extends access. Revoke
affects only `manual_beta` entitlements. An active entitlement from `payment`
or `support` is protected from this command.

An already signed-in tester can use `Check access` in Settings after the grant;
the session endpoint reads the current entitlement on every refresh. Financial
workspace data stays on the device.

## Production boundary

Run the API on loopback behind an HTTPS reverse proxy:

```text
money.nuqora.app  -> static PWA
api.nuqora.app    -> reverse proxy -> 127.0.0.1:3001
```

The proxy must preserve `Host`, set `X-Forwarded-For` itself, remove
client-supplied forwarding headers, enforce request-size and timeout limits,
and redirect HTTP to HTTPS. `TRUST_PROXY=127.0.0.1` assumes the proxy connects
from loopback; change it only to the exact trusted proxy network.

The production repository configuration uses Caddy, whose reverse proxy
replaces spoofable incoming `X-Forwarded-*` values by default. Installation,
service users, TLS, release layout, and database-role setup are documented in
[the deployment runbook](../deploy/README.md).

Before production startup, the API verifies PostgreSQL and SMTP connectivity.
`/health/live` checks the process, while `/health/ready` checks PostgreSQL.

## Maintenance

Create a scheduled cleanup job for:

- consumed or expired email codes older than the approved retention period;
- expired or revoked sessions older than the approved retention period.

Do not delete accounts or entitlement audit records until account-deletion,
receipt-retention, and support policies are approved. The audit foreign keys
intentionally prevent removing referenced accounts or entitlements.

Rotate signing keys by introducing a new `ENTITLEMENT_KEY_ID`, publishing its
public key before issuance, and retaining the previous public key until every
token signed by it has expired.
