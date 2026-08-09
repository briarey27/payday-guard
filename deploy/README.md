# Nuqora VPS deployment

Status: first production beta deployment completed on 2026-07-30; repeatable
deployment automation is prepared in the repository but is not installed on
the VPS yet. Automated encrypted off-VPS backups remain pending.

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

## Current production deployment

The first production beta deployment was verified with this state:

| Item | Deployed value |
| --- | --- |
| VPS | Ubuntu 26.04 LTS, `201.24.123.121` |
| Source | private GitHub repository, branch `main` |
| Deployed commit | `61906495f15ccf4d954fa6a73b2336f1b3954edb` |
| Release directory | `/srv/nuqora/releases/20260729T195439Z` |
| Node.js | `24.18.1` |
| pnpm | `10.33.0` through Corepack |
| PostgreSQL | `18.4`, cluster `18/main` |
| Caddy | `2.11.4` from the official stable repository |
| SMTP | `smtp.timeweb.ru:465`, implicit TLS, `no-reply@nuqora.app` |
| Public firewall | TCP 22, 80, 443 and UDP 443; Zabbix 10050 only from approved Timeweb addresses |

All four DNS names resolve publicly to the VPS. Caddy obtained trusted
certificates for them. The landing page, Money PWA, API live/ready checks,
email-code authentication, an authenticated Free session, a manual beta Full
grant, and the entitlement audit write were verified from outside the VPS.

The access API runs as `nuqora-api`, listens only on `127.0.0.1:3001`, and is
enabled through `nuqora-access.service`. PostgreSQL listens only on loopback.
SSH root login and password authentication are disabled after key-based access
through the sudo-capable `nuqora-admin` account was verified.

Secrets remain outside the repository:

```text
/etc/nuqora/access.env                    root:nuqora-api       0640
/etc/nuqora/migration.env                 root:nuqora-migrator  0640
/etc/nuqora/operator.env                  root:root             0600
/etc/nuqora/keys/entitlement-private.pem  root:nuqora-api       0640
```

The remaining operational work is intentionally deferred:

- install and verify the prepared repeat-deployment and rollback automation;
- automate encrypted PostgreSQL backups and off-VPS retention;
- test restoration from an automated backup on a separate database;
- add retention/cleanup jobs for expired email codes and sessions;
- keep at least one known-good previous application release after the next
  deployment.

## Before connecting to the VPS

The authoritative Timeweb DNS has these records:

| Type | Host | Value | TTL |
| --- | --- | --- | --- |
| A | `nuqora.app` | `201.24.123.121` | `600` |
| A | `www.nuqora.app` | `201.24.123.121` | `600` |
| A | `money.nuqora.app` | `201.24.123.121` | `600` |
| A | `api.nuqora.app` | `201.24.123.121` | `600` |

Before a new deployment or DNS change, confirm the public answers return the
intended VPS IP. Caddy obtains and renews certificates automatically when ports
80 and 443 are reachable.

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
| `dist-server/`, `server/migrations/`, and production dependencies | `/srv/nuqora/access/current` |

`dist-server/` is compiled JavaScript, not a self-contained bundle. Do not
point it at the mutable checkout's `node_modules`. Copy `package.json` and
`pnpm-lock.yaml` into the release's `access/` directory, then install a locked
production dependency tree there:

```bash
cd "/srv/nuqora/releases/${RELEASE_ID}/access"
pnpm install --prod --frozen-lockfile --ignore-scripts
```

Run that step before changing `current`. The `--ignore-scripts` flag prevents
dependency lifecycle scripts from running with release-owner privileges.

Use immutable release directories and change the three `current` symlinks only
after every artifact has been copied. A release should look like:

```text
/srv/nuqora/releases/20260729T190000Z/
  access/
    dist-server/
    node_modules/
    package.json
    pnpm-lock.yaml
    server/migrations/
  landing/
  money/
```

The release directory is owned by `root` and is read-only to the service users.
Caddy needs read access to `landing/` and `money/`; `nuqora-api` and
`nuqora-migrator` need read access to `access/`.

## Operating-system identities

Use separate unprivileged users:

- `nuqora-deploy` owns the mutable GitHub checkout and disposable build
  workspace;
- `nuqora-api` runs only the access API;
- `nuqora-migrator` runs only the one-shot migration unit;
- `nuqora-operator` runs only the manual beta-entitlement command;
- the packaged `caddy` user serves the static files and reverse proxy.

`/srv/nuqora` and every release directory are owned by `root`. Only
`/srv/nuqora/repository` and the disposable `/srv/nuqora/builds` workspace are
owned by `nuqora-deploy`; otherwise a compromised read-only GitHub deploy key
or checkout process could replace active release paths.

The API user must not be able to read `/etc/nuqora/migration.env` or the manual
operator database credentials. Recommended permissions:

```text
/etc/nuqora/access.env                         root:nuqora-api       0640
/etc/nuqora/migration.env                      root:nuqora-migrator  0640
/etc/nuqora/keys/entitlement-private.pem       root:nuqora-api       0640
/etc/nuqora/operator.env                       root:nuqora-operator  0640
/etc/nuqora/grants.sql                         root:root             0644
```

Install the units from `deploy/systemd/` into `/etc/systemd/system/`.

The administrative SSH account is `nuqora-admin`. It uses a public key and
belongs to the `sudo` group. The effective SSH policy is:

```text
PermitRootLogin no
PubkeyAuthentication yes
PasswordAuthentication no
KbdInteractiveAuthentication no
```

Validate changes with `sshd -t` and `sshd -T` before reloading `ssh`. Keep an
existing session open until a fresh key-only `nuqora-admin` connection and
`sudo` have both succeeded.

UFW uses `deny incoming`, `allow outgoing`, and permits:

- TCP 22 for SSH;
- TCP 80 for HTTP and ACME;
- TCP 443 and UDP 443 for HTTPS and HTTP/3;
- TCP 10050 only from the three addresses configured in
  `/etc/zabbix/zabbix_agentd.conf`.

Do not expose ports 3001, 5432, or Caddy's loopback admin port 2019.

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
port: 465
transport security: implicit TLS
username: full mailbox address
password: mailbox password
```

The deployed configuration uses `SMTP_SECURE=true`. Timeweb also supports port
587 with STARTTLS and `SMTP_SECURE=false`; the application sets
`requireTLS=true` in that mode. Use the created Nuqora mailbox for `SMTP_USER`
and `SMTP_FROM`. Set `PLUS_BETA_REQUEST_TO` to the mailbox where the operator
will review test-access requests; it defaults to `SMTP_USER` when omitted.
Store the SMTP password only in `/etc/nuqora/access.env`; never
commit it or paste it into an issue or chat. The API verifies SMTP connectivity
before it begins listening, so an invalid mailbox configuration fails closed.

Official provider reference:
[Timeweb SMTP settings](https://timeweb.cloud/docs/mail/configuring-email-clients/microsoft-outlook).

## Manual beta Full access

Authentication creates a Free session. Full is granted separately from an SSH
operator shell with the limited `nuqora_entitlement_operator` PostgreSQL role.
Keep its URL in `/etc/nuqora/operator.env`; never load this file into the API
service.

Before sourcing it, require both existence and non-empty contents:

```bash
test -s /etc/nuqora/operator.env
stat -c '%A %U:%G %s bytes %n' /etc/nuqora/operator.env
```

Run the production command from the active access release:

```bash
cd /srv/nuqora/access/current
node dist-server/scripts/manage-beta-entitlement.js grant \
  --email "$BETA_EMAIL" \
  --expires-at "$BETA_EXPIRES_AT" \
  --reason "$BETA_REASON"
```

Every change requires a future expiry and reason and writes an append-only
audit record. The account must already have completed email verification.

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

One access-controlled manual schema backup was created during bootstrap, but
scheduled, encrypted, off-VPS backups are not configured yet. Do not treat the
bootstrap dump as the production backup strategy.

## Repeatable deployment automation

The repository includes a reviewed server-side release command and thin GitHub
Actions entrypoints:

- `deploy/scripts/nuqora-release` accepts one full Git commit SHA, fetches it
  through the VPS read-only deploy key, verifies that it belongs to
  `origin/main`, runs the normal non-e2e verification, builds all three
  surfaces, installs locked production dependencies, and assembles a root-owned
  immutable release;
- `deploy/systemd/nuqora-access-migrate@.service` runs migrations from the new
  release before activation instead of temporarily pointing the active service
  at an unverified release;
- `.github/workflows/deploy-production.yml` exposes a manual `Run workflow`
  form suitable for a private repository on GitHub Free;
- `.github/workflows/manage-beta-access.yml` grants or revokes time-bounded
  beta access through a separate restricted SSH key.

The release command serializes deployments, reapplies the separately installed
root-owned least-privilege grants, switches the access, landing, and Money
symlinks, restarts the API, checks the internal and public health endpoints, and
restores the previous application symlinks when activation fails. It
deliberately never reverses a database migration. Every migration must
therefore remain compatible with at least the previous application release.

The GitHub-hosted runner never receives the PostgreSQL, SMTP, runtime, or
entitlement-signing secrets. It receives only a restricted SSH private key and
the verified VPS host key. The VPS continues pulling the private repository
through its existing read-only deploy key.

### One-time VPS installation

Run these steps from the trusted checkout as `nuqora-admin`. Inspect the files
before installing them:

```bash
sudo -u nuqora-deploy git -C /srv/nuqora/repository fetch \
  --force \
  origin \
  '+refs/heads/main:refs/remotes/origin/main'
sudo -u nuqora-deploy git -C /srv/nuqora/repository switch \
  --detach \
  refs/remotes/origin/main
cd /srv/nuqora/repository
sudo -u nuqora-deploy git -C /srv/nuqora/repository rev-parse HEAD
```

Confirm that the reported SHA is the reviewed automation commit before
installing root-owned files from it.

The recommended installation path is one reviewed command. It validates the
sudoers fragment before installation, creates the non-login operator identity
when needed, installs the root-owned commands, unit, and grants file, fixes the
operator-environment permissions, validates the complete sudoers
configuration, and reloads systemd:

```bash
sudo deploy/scripts/install-github-automation
```

The commands below document the installer's material actions for review and
manual recovery; do not repeat them after the installer succeeds.

```bash
sudo install -o root -g root -m 0755 \
  deploy/scripts/nuqora-release \
  /usr/local/sbin/nuqora-release
sudo install -o root -g root -m 0755 \
  deploy/scripts/nuqora-beta \
  /usr/local/sbin/nuqora-beta
sudo install -o root -g root -m 0755 \
  deploy/scripts/nuqora-deploy-ssh \
  /usr/local/bin/nuqora-deploy-ssh
sudo install -o root -g root -m 0755 \
  deploy/scripts/nuqora-beta-ssh \
  /usr/local/bin/nuqora-beta-ssh
sudo install -o root -g root -m 0644 \
  deploy/systemd/nuqora-access-migrate@.service \
  /etc/systemd/system/nuqora-access-migrate@.service
sudo install -o root -g root -m 0644 \
  deploy/postgres/grants.sql \
  /etc/nuqora/grants.sql
sudo systemctl daemon-reload
```

Create a non-login operating-system identity for the already least-privileged
entitlement-operator database role:

```bash
sudo useradd \
  --system \
  --create-home \
  --home-dir /var/lib/nuqora-operator \
  --shell /usr/sbin/nologin \
  nuqora-operator
sudo chown root:nuqora-operator /etc/nuqora/operator.env
sudo chmod 0640 /etc/nuqora/operator.env
```

If `nuqora-operator` already exists, skip `useradd` and verify it with
`getent passwd nuqora-operator`. The account needs no sudo membership and no
interactive shell.

Open a dedicated sudoers fragment with
`sudo visudo -f /etc/sudoers.d/nuqora-github-actions`, add exactly these two
rules, then validate the complete configuration with `sudo visudo -c`:

```text
nuqora-admin ALL=(root) NOPASSWD: /usr/local/sbin/nuqora-release *
nuqora-admin ALL=(nuqora-operator) NOPASSWD: /usr/local/sbin/nuqora-beta *
```

The root-owned SSH gateways validate every argument before they invoke either
sudo rule. The release command independently accepts only a 40-character SHA
reachable from `origin/main`; the beta command accepts only base64url values and
the fixed durations 7, 30, or 90 days.

The release never executes a `grants.sql` taken directly from the commit being
deployed. It uses only `/etc/nuqora/grants.sql`, which must be owned by root and
must not be group- or world-writable. If a reviewed migration adds a table or
sequence, install the matching reviewed grants file before deploying that
commit. An outdated grants file should make the new API health check fail and
trigger application-symlink rollback without reversing the migration.

### Restricted GitHub SSH keys

Generate two keys on a trusted workstation. Do not add passphrases because the
private keys will be used non-interactively by GitHub Actions:

```bash
ssh-keygen -t ed25519 -N '' \
  -f ~/.ssh/nuqora-actions-deploy \
  -C nuqora-github-deploy
ssh-keygen -t ed25519 -N '' \
  -f ~/.ssh/nuqora-actions-beta \
  -C nuqora-github-beta
```

Add the two public keys to
`/home/nuqora-admin/.ssh/authorized_keys`, each on one physical line. Preserve
the complete `ssh-ed25519 ...` content from the corresponding `.pub` file:

```text
restrict,command="/usr/local/bin/nuqora-deploy-ssh" ssh-ed25519 DEPLOY_PUBLIC_KEY nuqora-github-deploy
restrict,command="/usr/local/bin/nuqora-beta-ssh" ssh-ed25519 BETA_PUBLIC_KEY nuqora-github-beta
```

When both `.pub` files are already on the VPS, the idempotent helper performs
the same installation and refuses to reuse a key that already has different
options:

```bash
deploy/scripts/install-github-authorized-keys \
  /path/to/nuqora-actions-deploy.pub \
  /path/to/nuqora-actions-beta.pub
```

Keep the directory and file owned by `nuqora-admin`, with modes `0700` and
`0600`. The OpenSSH `restrict` option disables forwarding, agent forwarding,
X11 forwarding, PTY allocation, and user startup commands. The forced command
prevents either GitHub key from opening an interactive shell.

Verify the VPS Ed25519 host-key fingerprint over the existing trusted
administrative connection:

```bash
sudo ssh-keygen -lf /etc/ssh/ssh_host_ed25519_key.pub
```

Compare it with the fingerprint of the `ssh-keyscan -t ed25519` result before
storing the complete known-hosts line in GitHub. Do not accept an unverified
scan merely because it came from the expected IP address.

### GitHub Free repository secrets

In `Settings -> Secrets and variables -> Actions`, create these repository
secrets:

| Secret | Value |
| --- | --- |
| `VPS_HOST` | The SSH hostname or IP address, currently `201.24.123.121` |
| `VPS_USER` | `nuqora-admin` |
| `VPS_KNOWN_HOSTS` | The verified Ed25519 known-hosts line |
| `DEPLOY_SSH_KEY` | Complete private `nuqora-actions-deploy` key |
| `BETA_SSH_KEY` | Complete private `nuqora-actions-beta` key |

No GitHub environment is required. GitHub Free does not provide environment
secrets or required-reviewer gates for a private repository, so both workflows
require an explicit confirmation word and refuse to run from a ref other than
`main`. Only repository users with write access should be allowed to trigger or
change these workflows.

After the workflows are committed and pushed to `main`:

1. run `Manage beta access` with a verified test account and a seven-day grant;
2. confirm that the tester can refresh Full access and that the audit row was
   written;
3. run `Deploy production` for the current full `main` SHA;
4. confirm the reported release ID, all five public checks, offline PWA launch,
   and IndexedDB preservation.

Until encrypted off-VPS backup automation is installed, create the documented
access-controlled backup before deploying a commit that introduces a new SQL
migration. A failed deployment rolls back application symlinks only; it never
claims to roll back the database.
