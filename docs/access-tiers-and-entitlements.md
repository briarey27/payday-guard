# Access Tiers and Entitlements

Status: client, backend, and manual beta grants deployed for the production beta

## Product contract

Nuqora money remains useful without an account. Opening the public PWA creates
an anonymous local Free workspace. Authentication is required only to activate
or restore Full access.

The user-facing name of the `full` tier is **Plus**. Domain types, persisted
entitlements, server commands, and the technical sections below retain `full`
and “Full” for backward compatibility; product copy must show “Plus”.

Free and Full change available product capabilities. They do not create
different financial-data formats or calculation engines.

## Free capabilities

Free access:

- supports at most five active financial events;
- uses the simple daily check-in instead of detailed purchase tracking;
- hides advanced daily-limit and forecast settings;
- keeps backup, import, balance correction, and the safe daily limit available;
- uses the same safe-to-spend engine as Full.

An active event is a financial checkpoint whose status is not `archived`.
Editing, archiving, or deleting an existing event remains available at the
limit. Restoring an archived event or creating another active event is blocked
when five active events already exist.

Existing or imported data is never deleted to enforce a tier. If a workspace
contains more than five active events, every event continues to participate in
the calculation, but another event cannot be created or restored until the
active count is below the limit.

Advanced settings and a previously selected detailed-tracking preference remain
stored when unavailable. Free access changes the effective UI capabilities; it
does not silently rewrite the user's stored settings.

## Full capabilities

Full access:

- removes the active-event limit;
- exposes detailed purchase tracking;
- exposes advanced daily-limit and forecast settings.

Additional Full capabilities may be approved later. Components must not infer
access rules independently; they consume the central capability model.

## Local development override

The Vite development build exposes a Free/Full plan switch in Settings. The
selection is stored in browser local storage and overrides the effective client
capabilities, including detailed tracking, advanced settings, and the active
event limit. It does not change the authenticated session or server entitlement.

The control and its setter are guarded by `import.meta.env.DEV`; production
builds neither render the switch nor honor a persisted development override.

## Identity and entitlement

Email is a verified login identifier, not the database primary key. The server
assigns an opaque internal user id after a one-time email-code flow.

Authentication state and Full entitlement are separate:

- the online session identifies the user to the API;
- the entitlement states whether the user has Full access;
- a signed, locally cached entitlement allows a documented offline grace
  period.

The server stores identity, session, and entitlement records only. Balance,
events, expenses, goals, check-ins, corrections, and notes remain local unless
a separate encrypted-data service is explicitly approved.

For the beta, Full may be granted manually after email verification. A future
payment provider changes entitlement state only after a verified webhook; a
checkout return URL is never the source of truth.

## Client API contract

The PWA includes the optional email-code UI and access API client. The client is
enabled only when the public build-time variable `VITE_ACCESS_API_URL` contains
the API base URL. With no configured URL, Nuqora money makes no access request,
stays Anonymous Free, and explains in Settings that email activation is not
connected.

The client uses these versioned routes:

| Method | Route | Purpose |
| --- | --- | --- |
| `POST` | `/v1/auth/email/code` | Request a short-lived one-time code |
| `POST` | `/v1/auth/email/verify` | Verify the code and return the current session |
| `GET` | `/v1/auth/session` | Restore or refresh the current session |
| `POST` | `/v1/auth/sign-out` | Revoke the current session and clear its cookie |
| `POST` | `/v1/access/plus-beta-request` | Email an explicit Plus beta request from a verified Free account to the operator inbox |

Every request sends `credentials: include`. The backend uses a Secure, HttpOnly
session cookie, allows credentialed CORS only from the approved Nuqora Money
origin, verifies the request origin for state-changing routes, and never
returns session secrets to JavaScript.

`GET /v1/auth/session` and a successful verification return this conceptual
response:

```json
{
  "user": {
    "id": "opaque-user-id",
    "email": "verified@example.com"
  },
  "entitlement": {
    "tier": "full",
    "status": "active",
    "expiresAt": "2026-09-01T00:00:00.000Z"
  },
  "entitlementToken": "signed-ed25519-token"
}
```

An unauthenticated session request returns `401`; the client maps that to
Anonymous Free. An authenticated user may have no entitlement and therefore
remains Free. An anonymous response cannot contain an entitlement. The client
enables Full only for a `full` entitlement whose status is `active` or `grace`;
`expired` and `revoked` resolve to Free.

The code-request UI always shows a generic success message so it does not reveal
whether an address already has an account or entitlement. The response schema
is validated before it reaches the access store. A network failure preserves
the currently known tier; it does not delete the local financial workspace.

The Plus beta request is separate from authentication and entitlement mutation.
The client may remember an unchecked opt-in through the email-code flow, but it
sends the request only after verification. The authenticated endpoint derives
the email and public user id from the server session, accepts no user-supplied
identity, is origin-checked and rate-limited, and returns success only after the
operator notification is accepted by SMTP. It is a notification, not an
automatic grant. An active or grace Full account produces no notification.

`entitlementToken` is reserved for the later signed offline-entitlement stage.
The current client neither trusts nor caches that field.

## Implemented backend boundary

The repository now includes a separate Node.js access API with:

- normalized verified email identities and opaque public user IDs;
- HMAC-digested, short-lived, single-use email codes with attempt, cooldown,
  IP, and route rate limits;
- random opaque server sessions in host-only Secure, HttpOnly cookies;
- exact-origin checks and exact-origin credentialed CORS;
- PostgreSQL migrations for accounts, codes, sessions, and entitlements;
- a CLI-only, time-bounded manual beta-grant workflow using a separate
  entitlement-operator database role and append-only audit records;
- SMTP delivery with a development-only console transport;
- Ed25519-signed, scoped, versioned entitlement JWTs;
- health checks, bounded database pooling, short transactions, and sanitized
  API errors.

Authentication creates an authenticated Free session unless the account has an
active or grace Full entitlement. The backend never receives the financial
workspace.

A verified Free user can explicitly request beta access from Settings. The
server sends the verified email, opaque public user id, and request timestamp to
`PLUS_BETA_REQUEST_TO` (or to `SMTP_USER` when that optional override is empty).
The request is not stored as financial data and does not change entitlement
state.

Manual beta Full access can be granted only after the account verifies its
email. The SSH-run operator command requires an explicit expiry and reason,
performs the entitlement mutation and audit insert atomically, and has no
public HTTP route. Repeating a grant cannot shorten an active manual beta
period. The command cannot revoke active payment or support entitlements.

The backend is deployed at `api.nuqora.app` with production PostgreSQL, SMTP,
HTTPS, and the least-privilege runtime, migration, and entitlement-operator
roles described in the deployment runbook. The PWA does not yet verify or cache
the signed token, so offline Full restoration remains pending.

## Remaining access work

- install and verify repeatable deployment plus backup automation described in
  the deployment runbook;
- approve and implement the exact retention and cleanup policy;
- publish the entitlement public key and verify signed tokens inside the PWA;
- approve the offline grace duration and clock-skew behavior;
- document account deletion, email change, audit, localization, and incident
  procedures for collected identity data.

## Enforcement

Capability checks belong in both places:

- presentation checks hide or disable unavailable actions and explain limits;
- service checks prevent restricted mutations even if a UI path is missed.

Client-only gating is not a security boundary against a user modifying the
downloaded application. Server-hosted services and payment state must enforce
authorization on the server.
