# Release and Commercialization Plan

Status: proposal, not implemented

Prepared: 2026-07-22

## Objective

Publish Payday Guard as an installable offline-first PWA, introduce it through
an indexable marketing site, validate willingness to pay, and only then expand
into recurring billing and a second payment region.

This plan does not change the current product contract. In particular, the
current app remains local-first, stores financial data in IndexedDB, and does
not require an account for core use.

## Recommended decisions

1. Put the public marketing site on the main domain and the PWA on an app
   subdomain, for example:

   ```text
   https://paydayguard.example        public landing and content
   https://app.paydayguard.example    installable PWA
   https://api.paydayguard.example    identity and entitlement API, when added
   ```

2. Keep one PWA codebase and one product identity for all markets. Do not create
   independent Russian and international copies unless availability or law
   makes separate origins unavoidable.
3. Separate payment routing from application hosting. A Russian checkout and an
   international checkout may issue the same internal entitlement.
4. Keep first use account-free. Ask for an email only when the user buys,
   restores a purchase, or explicitly enables a future cloud service.
5. Keep purchase recovery separate from financial-data recovery. Restoring a
   paid entitlement must not imply that local financial records were backed up.
6. Plan one Plus entitlement with both monthly and annual billing. Do not publish
   prices or open checkout until recurring value, renewal, cancellation, refund,
   tax, and merchant responsibilities are ready.
7. Launch one legally operable merchant region first. Add the second region
   only after its merchant, tax, payout, and sanctions checks have passed.

## Why the landing and PWA should use different origins

The current PWA is already configured for a root `start_url` and a root-scoped
application. Keeping it at the root of `app.` avoids a path migration.

The split also gives the project these properties:

- the PWA service worker cannot take control of marketing pages;
- the marketing site can ship static HTML and content independently;
- application routes can be marked `noindex` without hiding the landing;
- a landing release cannot evict or unexpectedly replace the offline app shell;
- app hosting, caching, and rollback can be tested independently;
- the main domain concentrates indexable content and external links.

Hosting the app at `/app/` on the main origin remains possible, but it requires
explicit Vite base, manifest `start_url`, manifest scope, service-worker scope,
asset-path, SPA-rewrite, and cache-boundary work. It has no clear advantage for
the current codebase.

## Target operating model

```text
Search, article, referral, or advertisement
                    |
                    v
          Indexable marketing site
                    |
              "Open the app"
                    |
                    v
       Local-first PWA on app subdomain
          |                       |
   local financial data      optional purchase
     in IndexedDB                  |
                                  v
                       identity + entitlement API
                                  |
                     +------------+------------+
                     |                         |
                RU payment adapter       ROW payment adapter
```

The entitlement API stores purchase state, not the user's balance, payments,
expenses, checkpoints, forecast, or check-ins.

## Sequence and gates

### Stage 0 — commercial and legal decisions

Goal: remove blockers that would invalidate later technical work.

Decisions required:

- first paid market: Russia or rest of world;
- merchant form and country for that market;
- whether the first paid offer is lifetime, annual, or monthly;
- which benefits are paid and which remain the free core;
- refund policy and subscription-cancellation policy;
- whether email-based purchase recovery is acceptable;
- whether a future encrypted cloud backup is in scope.

Actions:

- obtain written pre-approval or a completed merchant account from the chosen
  payment provider before integrating its API;
- have a qualified specialist review the offer, recurring-payment consent,
  fiscal receipts, privacy notice, data localization, and cross-border transfer;
- write a one-page paid-tier hypothesis and test it with target users;
- decide the initial support channel and response-time promise.

Exit gate:

- one provider is ready to accept a test payment and payout to the real merchant;
- the paid offer can be explained in one sentence;
- cancellation, refund, receipt, and support responsibilities are assigned.

### Stage 1 — measurement and message validation

Goal: prove that target users understand the promise before building billing.

Actions:

- interview 10–15 people who match the target audience;
- ask them to explain the product back in their own words;
- observe at least 10 first setups without coaching;
- validate three message variants, centered on:
  - a safe amount for today;
  - obligations already hidden inside the visible balance;
  - privacy and no bank connection;
- define the event dictionary from
  [Acquisition and metrics](./acquisition-and-metrics.md);
- ensure analytics never includes entered amounts, event titles, notes, balance,
  debt details, or backup contents.

Exit gate:

- at least 8 of 10 observed users reach and understand the first daily amount;
- the median time from app open to the first useful result is at most 3 minutes;
- the chosen landing message is understood without a verbal explanation.

These are internal launch gates, not industry benchmarks.

### Stage 2 — public landing and PWA publication

Goal: make the product discoverable, usable in a browser, and installable.

Actions:

- publish the static marketing site described in
  [Landing and SEO brief](./landing-and-seo-brief.md);
- deploy the current PWA to the app subdomain over HTTPS;
- keep app pages out of search indexes;
- add production monitoring for landing availability, app-shell availability,
  service-worker errors, and release version;
- decide the public update policy. The current PWA uses `autoUpdate`, which can
  activate a worker and reload an open client. For a financial-input flow,
  prompt-based activation after the current action is saved may be safer;
- test a fresh visit, repeat visit, offline launch, update, and local-data
  preservation on Android, iOS, and desktop;
- provide platform-specific install education only after the user has seen the
  first useful daily amount;
- make web use fully valid when installation is unavailable or declined.

Exit gate:

- the landing and PWA can be deployed and rolled back independently;
- all manual PWA scenarios pass;
- an available update cannot discard unsaved form state without warning;
- a routine PWA update does not replay first-launch onboarding or lose data;
- the landing meets the technical acceptance criteria in the SEO brief.

### Stage 3 — entitlement before recurring billing

Goal: establish reliable purchase and recovery semantics independently of any
one payment provider.

Actions:

- implement the optional identity and entitlement boundary described in
  [Identity, billing, and regions](./identity-billing-and-regions.md);
- support email one-time-code sign-in only for buy/restore/manage actions;
- process payment webhooks as the source of truth;
- issue a locally cacheable, signed entitlement with an offline grace period;
- add a restore-purchase flow and a receipt-based manual support fallback;
- test duplicate webhooks, delayed webhooks, refunds, cancellations, expired
  subscriptions, clock skew, offline launch, and provider outage.

Exit gate:

- at least 95% of scripted restore attempts succeed without support;
- duplicate or reordered webhooks cannot create duplicate access or charges;
- financial records never leave the device during buy or restore;
- the user can see plan, renewal date, provider, and cancellation route.

### Stage 4 — limited paid release

Goal: validate willingness to pay without scaling acquisition.

Actions:

- invite 30–50 activated users;
- offer one clearly described Plus entitlement with monthly and annual billing,
  not multiple feature bundles;
- collect reasons for buying, declining, refunding, and cancelling;
- manually review every failed checkout and restore request;
- do not buy broad traffic yet.

Exit gate:

- at least 10 real purchases from target users;
- at least 5 purchases came from users who returned after initial activation;
- the product has a credible answer to "why is this recurring?" before either
  paid billing period is launched;
- refund and support load are operationally acceptable.

### Stage 5 — repeatable acquisition

Goal: find one channel with measurable unit economics.

Actions:

- run one acquisition experiment at a time;
- start with high-intent search and audience partnerships;
- use sponsored placements for qualified traffic, not for manipulating search;
- evaluate the complete chain from session to retained paid user;
- stop experiments at their predefined loss limit.

Exit gate for scaling a paid channel:

- attribution is reliable enough to identify source and campaign;
- at least 10 paid conversions exist for the channel or the experiment reaches
  its predefined sample limit;
- contribution-margin LTV to CAC is at least 3:1;
- payback is no longer than 3 months for a monthly plan, or is covered by the
  first payment for an annual/lifetime offer;
- D30 retention of acquired users is not materially worse than organic users.

### Stage 6 — second payment region

Goal: add reach without forking the product.

Actions:

- onboard the second legal merchant and provider;
- add its provider adapter behind the same entitlement contract;
- route by the user's explicit billing country and supported payment methods;
- use IP location only as a default, never as the sole decision;
- keep one product account where legally possible;
- publish region-specific price, tax, refund, and merchant disclosures;
- test a user moving between regions without duplicating entitlement.

Exit gate:

- sanctions, payout, tax, and data-transfer reviews are complete;
- cross-region support and refund ownership is documented;
- the PWA origin and local financial-data store remain unchanged.

## Monetization sequence

The current local app has a strong privacy proposition but little recurring
server cost. A monthly subscription that only unlocks local calculations may
feel arbitrary. The recommended sequence is:

1. free core that proves the safe-to-spend value;
2. paid founder lifetime license or annual Plus experiment;
3. monthly subscription only after a recurring benefit exists;
4. optional encrypted cloud backup or multi-device service only after its
   privacy and recovery model is separately accepted.

Potential paid benefits are hypotheses, not approved scope:

- encrypted, opt-in cloud backup and restore;
- multiple device access;
- scheduled reminders and recovery services;
- additional planning scenarios or longer-term tools that do not weaken the
  free core promise.

Any selected benefit must be added to the product owner documents before
implementation.

## Release risks and mitigations

| Risk | Consequence | Mitigation |
| --- | --- | --- |
| Two app origins are launched | Separate IndexedDB stores look like lost data | Keep one PWA origin; use payment adapters rather than app copies |
| Landing and app share a broad service-worker scope | Marketing pages become stale or offline unexpectedly | Isolate the PWA on `app.` |
| Payment success redirect is trusted | Forged premium access | Grant access only after verified webhook/provider lookup |
| Restore purchase is confused with restore data | User expects financial records on a new phone | Use separate copy and separate actions |
| Subscription launches without recurring value | High churn and distrust | Validate lifetime/annual first; interview cancellations |
| Provider is selected before merchant approval | Integration cannot go live | Complete KYC and payout test first |
| Financial data leaks into analytics | Loss of the core privacy promise | Event allowlist; never send amounts or user-entered text |
| A Russian and ROW stack share personal data casually | Localization or transfer violation | Region review and data map before collecting email |
| Update activates during a financial action | Confusion or loss of unsaved UI state | Define update UX and release QA; preserve IndexedDB |

## Decisions still needed from the product owner

1. Which legal entities and bank accounts are actually available in Russia and
   outside Russia?
2. Is the first paid launch Russia-first or international-first?
3. What ongoing benefit makes the monthly and annual subscriptions fair?
4. Is email acceptable for optional purchase recovery?
5. Does the product promise only entitlement recovery, or also encrypted
   financial-data recovery?
6. Which domain and brand spelling will be used?

## Reference notes

- Vite PWA derives manifest and worker scope from the configured base unless it
  is explicitly overridden:
  [vite-plugin-pwa source](https://github.com/vite-pwa/vite-plugin-pwa/blob/main/src/options.ts).
- Browser and platform install behavior varies, and iOS does not support the
  custom `beforeinstallprompt` flow:
  [MDN installability guide](https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Guides/Making_PWAs_installable).
