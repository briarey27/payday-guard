# Nuqora VPS deployment

Status: production files prepared; server installation and deployment pending

This runbook deploys three independent public surfaces:

```text
nuqora.app        -> static under-construction umbrella page
www.nuqora.app    -> permanent redirect to nuqora.app
money.nuqora.app  -> static Nuqora Money PWA
api.nuqora.app    -> Caddy -> 127.0.0.1:3001 Node.js access API
```

PostgreSQL and the Node.js API stay on the VPS. Caddy is the only process that
listens publicly on ports 80 and 443. PostgreSQL must not listen on a public
interface.

## Before connecting to the VPS

The authoritative Timeweb DNS currently has `nuqora.app` and
`www.nuqora.app` pointing to `201.24.123.121`. Public recursive resolvers are
still converging on the new value.

Add these records before enabling the corresponding Caddy sites:

| Type | Host | Value | TTL |
| --- | --- | --- | --- |
| A | `money.nuqora.app` | `201.24.123.121` | `600` |
| A | `api.nuqora.app` | `201.24.123.121` | `600` |

Do not request certificates until the authoritative answers for both names
return the VPS IP. Caddy obtains and renews certificates automatically when
ports 80 and 443 are reachable.

The server installation commands must be selected after confirming the VPS
distribution and version. The target runtime is:

- Node.js 24 LTS;
- PostgreSQL 16 or newer supported release;
- Caddy 2 from its official repository;
- a firewall that keeps SSH reachable and permits inbound TCP 80 and 443 only
  in addition to explicitly approved administration ports.

Do not expose ports 3001 or 5432 publicly.

## Build artifacts

From a clean checkout using Node.js 24:

```bash
pnpm install --frozen-lockfile
VITE_ACCESS_API_URL=https://api.nuqora.app pnpm build
```

The build produces:

| Directory | Deployment target |
| --- | --- |
| `dist/` | `/srv/nuqora/money/current` |
| `dist-landing/` | `/srv/nuqora/landing/current` |
| `dist-server/` plus `server/migrations/` | `/srv/nuqora/access/current` |

Use immutable release directories and change the three `current` symlinks only
after every artifact has been copied. A release should look like:

```text
/srv/nuqora/releases/20260729T190000Z/
  access/
    dist-server/
    server/migrations/
  landing/
  money/
```

The release directory is owned by `root` and is read-only to the service users.
Caddy needs read access to `landing/` and `money/`; `nuqora-api` and
`nuqora-migrator` need read access to `access/`.

## Operating-system identities

Use separate unprivileged users:

- `nuqora-api` runs only the access API;
- `nuqora-migrator` runs only the one-shot migration unit;
- the packaged `caddy` user serves the static files and reverse proxy.

The API user must not be able to read `/etc/nuqora/migration.env` or the manual
operator database credentials. Recommended permissions:

```text
/etc/nuqora/access.env                         root:nuqora-api       0640
/etc/nuqora/migration.env                      root:nuqora-migrator  0640
/etc/nuqora/keys/entitlement-private.pem       root:nuqora-api       0640
operator environment outside the release      root:root             0600
```

Install the units from `deploy/systemd/` into `/etc/systemd/system/`.

## PostgreSQL roles

Create three login roles with different random passwords:

- `nuqora_access_migrator`;
- `nuqora_access_runtime`;
- `nuqora_entitlement_operator`.

Create database `nuqora_access` owned by `nuqora_access_migrator`. Revoke
public database access, then grant `CONNECT` only to those three roles. Enter
passwords interactively with `createuser --pwprompt` or `\password`; do not put
them in shell history.

After the first release is active:

1. copy `deploy/env/migration.env.example` to
   `/etc/nuqora/migration.env` and set the migration URL;
2. run `systemctl start nuqora-access-migrate.service`;
3. as the PostgreSQL administrator, apply
   `deploy/postgres/grants.sql` to database `nuqora_access`;
4. copy `deploy/env/access.env.example` to `/etc/nuqora/access.env` and set
   the runtime URL plus application secrets.

Run the grants file again after a future migration introduces another table or
sequence. The runtime role cannot mutate entitlements. The operator role
cannot read email codes or sessions.

## Secrets and SMTP

Generate the HMAC secret on the VPS:

```bash
openssl rand -base64 48
```

Generate the Ed25519 signing key outside the release directory:

```bash
openssl genpkey -algorithm ED25519 \
  -out /etc/nuqora/keys/entitlement-private.pem
openssl pkey \
  -in /etc/nuqora/keys/entitlement-private.pem \
  -pubout \
  -out /etc/nuqora/keys/entitlement-public.pem
```

Timeweb documents these SMTP settings:

```text
host: smtp.timeweb.ru
port: 587
transport security: STARTTLS
username: full mailbox address
password: mailbox password
```

Use the created Nuqora mailbox for `SMTP_USER` and `SMTP_FROM`. Store its
password only in `/etc/nuqora/access.env`; never commit it or paste it into an
issue or chat. The API verifies SMTP connectivity before it begins listening,
so an invalid mailbox configuration fails closed.

Official provider reference:
[Timeweb SMTP settings](https://timeweb.com/ru/docs/pochta/osnovnye-voprosy-po-rabote-s-pochtoj/osnovnye-nastrojki-pochtovyh-klientov/).

## Caddy and TLS

Install `deploy/caddy/Caddyfile` as `/etc/caddy/Caddyfile`, then validate before
reload:

```bash
caddy validate --config /etc/caddy/Caddyfile
systemctl reload caddy
```

The configuration:

- redirects HTTP to HTTPS through Caddy automatic HTTPS;
- redirects `www` to the apex domain;
- applies SPA fallback only on the Money subdomain;
- gives fingerprinted assets a one-year immutable cache;
- forces revalidation for the app shell, manifest, and service worker;
- prevents search indexing of the temporary landing and PWA;
- sets a restrictive Content Security Policy;
- forwards API traffic only to loopback.

Caddy ignores spoofed incoming `X-Forwarded-*` values and creates the trusted
proxy headers itself. The API therefore keeps `TRUST_PROXY=127.0.0.1`.

Official references:
[automatic HTTPS](https://caddyserver.com/docs/automatic-https),
[SPA pattern](https://caddyserver.com/docs/caddyfile/patterns#single-page-apps),
and [reverse proxy](https://caddyserver.com/docs/caddyfile/directives/reverse_proxy).

## Start order

1. Confirm PostgreSQL is listening only on loopback or a local Unix socket.
2. Activate the release symlinks.
3. Run the migration unit.
4. Apply the least-privilege grants.
5. Start and enable `nuqora-access.service`.
6. Confirm `curl http://127.0.0.1:3001/health/ready` returns `{"status":"ok"}`.
7. Validate and reload Caddy.
8. Confirm certificate issuance in the Caddy journal.

## Production checks

Run these checks from outside the VPS:

```bash
curl -I https://nuqora.app/
curl -I https://www.nuqora.app/
curl -I https://money.nuqora.app/
curl https://api.nuqora.app/health/live
curl https://api.nuqora.app/health/ready
```

Then verify:

- `www` redirects once to the HTTPS apex URL;
- the Money document sends `X-Robots-Tag: noindex`;
- cookies created after OTP verification use the `__Host-` name and
  `Secure`, `HttpOnly`, `SameSite=Lax`, and `Path=/`;
- a disallowed `Origin` receives `403` on state-changing API routes;
- a valid OTP email arrives without leaking the code into service logs;
- the PWA opens again after the network is disabled;
- a deployment update does not remove the IndexedDB workspace.

End-to-end automation remains outside routine deployment checks. Follow
`docs/manual-qa.md` for device-level PWA verification.

## Rollback and backup

Keep at least the previous release directory. Rollback changes the three
`current` symlinks to the previous release, reloads Caddy for static assets, and
restarts the access API. Never roll back an already applied database migration
by editing its SQL file; write a new forward migration when a schema correction
is needed.

Create encrypted, access-controlled PostgreSQL backups before and after schema
migrations. Test restoration on a separate database. The financial workspace
does not need a server backup because it remains in the user's IndexedDB.
