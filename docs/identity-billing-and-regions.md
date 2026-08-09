# Identity, Billing, and Regions

Status: proposal, not implemented

Prepared: 2026-07-22

## Core conclusion

Reliable purchase recovery after loss of a phone requires one of two durable
things:

- an identity the service can verify again, such as an email one-time code; or
- a recovery secret/license key the user keeps outside the lost device.

There is no reliable account-free way to distinguish the original buyer from
another person after both the device and local data are gone.

The recommended compromise is optional, passwordless, purchase-only identity.
The user can start and use the free core with no account. Email verification is
introduced only for buying, restoring, managing, or enabling an optional cloud
service.

## Three separate concepts

The UI and architecture must not merge these concepts:

| Concept | Source of truth | What it restores |
| --- | --- | --- |
| Local financial workspace | IndexedDB on the device | Current plan and records on that device |
| Paid entitlement | Server plus verified provider events | Access to paid features |
| Financial backup | Current JSON export, or a future separately approved encrypted service | Financial records |

Restoring a purchase on a new phone restores the entitlement only. Today, the
user must separately import an exported JSON backup to restore financial data.
Uninstalling the PWA, clearing browser storage, device loss, or browser/OS
storage cleanup can remove local records; installation alone is not a backup.

## Recommended purchase and restore journey

### First purchase

1. The app creates or reuses a non-sensitive local installation identifier.
2. The user selects Buy Plus.
3. The service asks for email and verifies it with a short-lived one-time code.
4. The entitlement API creates an internal account and a checkout session.
5. The user completes the provider-hosted checkout.
6. The payment provider sends a signed webhook to the backend.
7. The backend verifies the event and updates the entitlement.
8. The app refreshes and caches a signed entitlement token.
9. The app shows plan, renewal or lifetime state, receipt route, and manage/cancel
   action.

The return URL from checkout is only a progress signal. It must never be the
source of truth for access.

### Restore on a new device

1. The user chooses Restore purchase.
2. The user enters the purchase email.
3. The service sends a short-lived one-time code.
4. After verification, the service returns current entitlements.
5. The app caches a signed entitlement for offline use.
6. The UI clearly states whether financial data is present locally and offers
   JSON backup import separately.

### Manual fallback

Support can verify a provider receipt or transaction ID and move or relink an
entitlement after additional checks. The procedure must be documented before
launch, including what evidence is acceptable and how account takeover is
prevented.

## Minimal server data

Conceptual records, not an implementation schema:

### Account

- opaque internal account ID;
- normalized email and verified-at timestamp;
- selected locale and billing region;
- created, updated, and deletion timestamps;
- no balance, expense, checkpoint, debt, goal, or note data.

### Provider customer link

- account ID;
- provider and merchant region;
- provider customer ID;
- provider subscription/payment ID;
- never raw card details.

### Entitlement

- internal product/plan key;
- status: active, grace, expired, refunded, revoked;
- access start and end;
- lifetime flag when relevant;
- source provider and source event version;
- last verified timestamp.

### Webhook inbox/audit

- provider event ID and type;
- received and processed timestamps;
- processing outcome;
- enough redacted metadata for idempotency and support;
- retention period defined in policy.

## Offline entitlement behavior

The PWA must remain useful without a network connection.

Recommended semantics:

- a lifetime purchase receives a long-lived signed entitlement that can be
  rechecked opportunistically;
- a subscription receives a signed lease valid beyond the next renewal date by
  a documented grace period;
- temporary provider/API failure does not instantly remove paid access;
- refund, chargeback, or cancellation takes effect after the app next reaches
  the service and within the disclosed grace policy;
- expiry must never delete local financial data;
- clock changes and a long-offline device need explicit tests.

The exact grace duration is a product and fraud decision. A 7–30 day range can
be evaluated; it is not approved by this document.

## Payment-provider abstraction

All providers should map to one internal vocabulary:

- checkout created;
- initial payment succeeded/failed;
- subscription active/past due/cancelled/expired;
- renewal succeeded/failed;
- refund or chargeback;
- entitlement active/until/lifetime;
- customer-management URL or cancellation route.

Provider event payloads must stay outside the application domain. The client
asks the entitlement service for current access and does not interpret provider
webhooks.

## Russian payment shortlist

Provider selection depends on the actual merchant form and negotiated approval.

| Candidate | Strength for this product | Important constraint |
| --- | --- | --- |
| CloudPayments | Built-in subscription schedules, retries, pre-charge email, payer cancellation, recurring analytics, cards/Pay methods/SBP | Confirm merchant approval, final tariff, fiscalization product, and support for the exact legal form before implementation |
| ЮKassa | Public onboarding path for self-employed people; broad Russian payment methods; saved methods and recurring charges; receipt tooling | The merchant controls charge schedule and cancellation; backend scheduler and dunning logic are still required |
| T-Bank acquiring | Recurring charge API and integrated acquiring/cash-register options | Public onboarding describes registered business and T-Bank business account; verify commercial fit |

Working recommendation:

- for an IP/OOO subscription-first launch, evaluate CloudPayments first because
  it owns more of the recurring schedule, retries, notification, and payer
  cancellation workflow;
- if the merchant is self-employed or the first offer is one-time, evaluate
  ЮKassa first and obtain written confirmation for the exact recurring scenario;
- run provider sandbox and support/cancellation tests before building UI around a
  provider promise.

Do not select on headline commission alone. Compare approval, payout, failed
payments, refunds, chargebacks, SBP recurring behavior, fiscal receipts, support,
webhook reliability, payer self-service, and migration/export options.

## International payment shortlist

### Paddle

Paddle can simplify international SaaS tax and subscription operations by acting
as merchant of record, but it currently blocks buyers in Russia, Russian
business sign-up, and payout to Russian accounts. It is only a candidate for a
legally eligible non-Russian merchant and non-Russian checkout.

### Stripe

Stripe is a strong direct processor where the merchant is in a supported
country, but Russia is not in its supported-country list. Unlike a merchant of
record, a direct Stripe model leaves more merchant tax and compliance work with
the product business.

Working recommendation:

- if an eligible non-Russian entity and bank account already exist, compare
  Paddle and Stripe for the rest-of-world adapter;
- prefer a merchant-of-record model for a very small team when eligibility and
  product category are approved;
- do not create a foreign company or misstate residence solely as a technical
  workaround without sanctions, tax, banking, and beneficial-owner advice;
- if no eligible international merchant exists, launch paid service in Russia
  first and keep the rest-of-world product free until the legal route exists.

## Do we need two deployments?

Usually no.

Recommended:

- one marketing domain with stable language URLs;
- one PWA origin;
- one internal entitlement contract;
- two provider adapters only when legally available;
- region-specific legal merchant and price disclosure;
- regional account storage only if required by the applicable data rules.

Avoid separate `ru-app` and `global-app` origins. Different origins have
different IndexedDB and service-worker storage, so moving between them can look
like data loss and can create two installed icons.

A second PWA origin is justified only if availability, hosting restrictions, or
law makes the primary origin unsuitable. If introduced, it needs an explicit
backup-transfer journey and should be treated as a migration, not a transparent
mirror.

## Regional identity and personal data

As soon as the service collects an email, receipt identity, IP-linked account,
or support record, the legal/privacy surface changes.

For Russian citizens, the current text of Article 18(5) of 152-FZ restricts
collection and storage operations using databases outside Russia, subject to
statutory exceptions. A specialist must determine the actual operator, legal
basis, notification duties, localization architecture, and any subsequent
cross-border transfer before launch.

Practical planning implications:

- map every collected field, processor, country, purpose, and retention period;
- keep Russian account data in an approved Russian database if required;
- do not silently copy email and account records into a global analytics or
  support tool;
- keep financial workspace data local unless the user separately opts into a
  documented service;
- make account deletion, email change, export, and support verification
  procedures explicit;
- review analytics cookies and advertising identifiers separately from product
  identity.

This document is architectural planning, not legal advice.

## Subscription consent and customer control

Before a recurring charge, the user must see and affirm:

- merchant legal name;
- price, currency, period, and first charge;
- date or rule for the next charge;
- automatic-renewal statement;
- trial and post-trial price, if any;
- cancellation method that is no harder than purchase;
- refund policy;
- what access remains after cancellation;
- a link to the offer and privacy notice.

The user should be able to:

- view subscription status inside the app;
- cancel without contacting support when the provider supports it;
- update the payment method;
- restore purchase using verified email;
- request deletion without losing statutory receipt records prematurely.

## Monetization options

Product direction as of 2026-08-09: keep a useful Free tier and launch the same
Plus entitlement with both monthly and annual billing after the commercial and
operational prerequisites below are complete. A lifetime/founder license is not
part of the current landing offer. Until checkout is ready, verified-email beta
users may receive a manually granted, time-limited Plus entitlement.

| Model | Fit now | Tradeoff |
| --- | --- | --- |
| One-time founder/lifetime license | Strongest initial fit for a local utility and easiest value explanation | No recurring revenue; future paid services need clear grandfathering |
| Annual Plus | Reasonable if ongoing updates/support or backup are included | Requires reliable renewal, recovery, and a recurring-value story |
| Monthly subscription | Defer until a recurring service is validated | Highest billing/support/churn load; weak fit if it only unlocks local calculations |
| Free core + optional encrypted service | Strong privacy-aligned long-term direction | Encryption, key recovery, sync conflicts, and regional data rules are a separate project |

Recommended experiment:

1. keep the safe-to-spend core useful for free;
2. grant Plus manually to a limited verified-email beta cohort;
3. interview testers and validate the recurring-value story;
4. launch one Plus entitlement with monthly and annual billing only after
   purchase, renewal, cancellation, refund, and recovery flows are ready;
5. never remove access to local data when paid access expires.

## Security and failure checklist

- provider secret keys exist only on the server;
- webhook signatures are verified and events are idempotent;
- checkout metadata uses opaque IDs, not financial content;
- one-time codes are short-lived, single-use, rate-limited, and not logged;
- account discovery does not reveal whether an email paid;
- entitlement tokens are signed, scoped, versioned, and revocable on refresh;
- cross-account linking requires re-verification;
- support cannot move an entitlement based on a screenshot alone;
- refunds and chargebacks remove access predictably but never erase local data;
- provider outage, email outage, delayed webhook, and duplicate webhook have
  documented user messages;
- backup import/export remains independent of identity.

## Decision gate before implementation

Record answers to all items:

- [ ] First paid market is chosen.
- [ ] Real merchant legal form and country are known.
- [ ] Provider account is approved, not merely planned.
- [ ] A test payout can reach the merchant account.
- [ ] Fiscal receipt solution is chosen where required.
- [ ] Paid benefit and billing period are approved.
- [ ] Cancellation and refund copy are approved.
- [ ] Email identity is accepted, or a recovery-key alternative is chosen.
- [ ] Russian data-localization review is complete if Russian identities are collected.
- [ ] ROW sanctions and beneficial-owner checks are complete if applicable.
- [ ] Financial-data recovery copy cannot be confused with purchase recovery.

## Sources checked for this proposal

- [CloudPayments recurring payments](https://cloudpayments.ru/features/recurrent)
- [CloudPayments developer documentation](https://developers.cloudpayments.ru/)
- [ЮKassa recurring payments](https://yookassa.ru/developers/payment-acceptance/scenario-extensions/recurring-payments/pay-with-saved)
- [ЮKassa merchant and self-employed conditions](https://yookassa.ru/docs/support/payments/conditions)
- [T-Bank acquiring API](https://www.tbank.ru/kassa/dev/payments/)
- [Paddle restrictions for Russia and Belarus](https://www.paddle.com/help/legal/sanctions/impact-of-sanctions-on-russia-and-belarus)
- [Stripe supported countries](https://stripe.com/global)
- [Article 18 of Russian Federal Law 152-FZ](https://www.consultant.ru/document/cons_doc_LAW_61801/cbf4e15b7c330f9372e876cdf2bc928bad7950ef/)
- [Federal Tax Service page for Federal Law 54-FZ](https://www.nalog.gov.ru/rn77/about_fts/docs/3909988/)
