# Acquisition and Metrics

Status: proposal, not implemented

Prepared: 2026-07-22

## Growth principle

Do not optimize for installs or cheap visits in isolation. The useful chain is:

> qualified visitor → first safe amount → repeat use → paid conversion → retained paid user

The first acquisition goal is learning, not scale.

## North-star and guardrail metrics

Proposed north-star metric:

> Weekly useful users: people who opened or updated their safe-to-spend plan on
> at least three distinct days in a rolling seven-day period.

This stays aligned with the product's daily guardrail role and avoids turning
expense volume into the main success measure.

Guardrails:

- median time to first daily amount;
- setup completion;
- D7 and D30 retention among activated users;
- balance-correction or daily check-in use;
- purchase-check use;
- restore-purchase success;
- refund and involuntary churn rate;
- support requests per 100 paid users;
- no financial amounts or free text in analytics.

## Funnel definitions

| Stage | Event/definition | Main metric |
| --- | --- | --- |
| Qualified landing session | Non-bot session from target country/intent that is not an immediate accidental exit | Qualified sessions |
| Landing intent | Primary CTA to open app | CTA clicks / qualified sessions |
| Setup start | User begins required financial setup | Setup starts / app opens |
| Activation | First valid safe daily amount is shown after setup | Activated / app opens |
| Early value | User performs a second meaningful action: check-in, correction, event review, or purchase check | Early value / activated |
| Install | PWA install accepted or standalone launch observed | Installed / eligible activated |
| D7 retention | Activated user returns on day 7 window, defined consistently | D7 retained / activated cohort |
| Purchase intent | Pricing viewed or checkout started | Checkout starts / eligible activated |
| Paid conversion | Verified provider event grants entitlement | New paid / eligible activated |
| Restored | New-device restore completes after identity verification | Successful restores / restore attempts |
| Retained paid | Entitlement remains paid and product is used in the period | Retained paid / paid cohort |

Use anonymous first-party cohort identifiers. Do not join advertising identity to
financial records.

## Initial internal gates

These are starting decision thresholds, not public promises or market
benchmarks. Recalibrate after the first 200 qualified landing sessions and at
least 30 activated users.

| Metric | Initial gate |
| --- | --- |
| Landing primary CTA rate | at least 12% of qualified sessions |
| Setup completion | at least 60% of setup starts |
| Activation from app open | at least 50% |
| Median time to first useful amount | at most 3 minutes |
| D7 retention among activated users | at least 25% |
| Install acceptance among eligible users shown post-value guidance | at least 15% |
| Checkout success from checkout start | at least 60% |
| Scripted purchase restoration success | at least 95% |
| Refund rate | below 5%, investigated qualitatively even when lower |

Do not scale paid traffic if activation or D7 retention misses the gate. Fixing
the landing alone cannot compensate for weak retained value.

## Event dictionary

Recommended event names and properties:

| Event | Allowed properties |
| --- | --- |
| `landing_viewed` | locale, page key, source group, campaign IDs |
| `landing_cta_clicked` | locale, CTA key, page key |
| `app_opened` | locale, release, browser class, standalone yes/no |
| `setup_started` | locale, source group |
| `setup_completed` | duration bucket, not entered values |
| `safe_amount_seen` | first time yes/no; never the amount |
| `meaningful_action_completed` | action key only |
| `install_guidance_shown` | platform class, eligible yes/no |
| `install_outcome` | accepted, dismissed, unsupported, manual-guide-opened |
| `pricing_viewed` | plan key, region, locale |
| `checkout_started` | provider key, plan key, region; no card details |
| `purchase_verified` | provider key, plan key, region |
| `restore_started` | region; no email |
| `restore_completed` | outcome category |
| `subscription_changed` | renewed, past_due, cancelled, expired, refunded |

Prohibited:

- balance, income, payment, expense, debt, savings, or purchase-check amounts;
- event names, notes, dates, backup contents, or display name;
- raw email, provider receipt, transaction ID, or payment method;
- detailed combinations that can reconstruct a user's financial situation.

## Acquisition sequence

### Phase 1 — founder-led discovery

Goal: 30–50 qualified users and direct learning.

Channels:

- personal network that matches the problem, without incentives for praise;
- user-research communities where recruitment is allowed;
- small finance/productivity communities with transparent founder posts;
- one-to-one outreach to people who have already expressed the problem;
- waitlist/referral from existing testers.

Offer a short assisted setup and ask for a follow-up after 7 days. Do not pay for
reviews or ask friends for artificial ratings.

### Phase 2 — high-intent search and useful content

Goal: acquire users already asking the problem.

Actions:

- publish the first six content pages from the landing brief;
- collect actual queries in Yandex Webmaster and Search Console;
- improve pages that receive impressions but low CTR or activation;
- test a small Yandex Direct search campaign in Russia after conversion goals
  work;
- use Google Search/Ads only in regions and merchant contexts where the account
  and ads are currently supported;
- send ad traffic to the page that answers the exact intent, not always home.

Google Ads currently pauses serving to users in Russia and advertisers based in
Russia, so it is not a Russian-market acquisition plan.

### Phase 3 — audience partnerships

Goal: borrow trust from relevant educators and communities.

Good partners:

- personal-finance educators focused on practical budgeting rather than trading;
- salary/career communities whose audience struggles between paydays;
- debt-support and mindful-spending educators who avoid shame;
- newsletters, podcasts, and independent media with a measurable audience.

Preferred commercial model:

- a useful worked example or honest review;
- tracked landing link and unique campaign code;
- fixed small test or performance component;
- disclosure and required advertising labeling;
- payment for audience access and content, not for a followed SEO link.

### Phase 4 — referrals

Goal: make satisfied use generate qualified introductions.

Only add a referral program after D30 retention and support quality are stable.
Possible reward hypotheses:

- extend paid access for both people;
- a founder discount with a clear cap;
- a non-financial badge is unlikely to be strong enough for this product.

Referral mechanics must not expose financial status or imply that a contact has
money problems.

### Phase 5 — rest-of-world launch

After the ROW merchant and English message are ready:

- targeted founder/community posts with transparent disclosure;
- English problem-led SEO pages;
- Product Hunt as a launch event, not a durable channel;
- small search campaigns against exact problem intent;
- partnerships with budgeting newsletters and creators;
- localized landing and price tests before broad display advertising.

## Should we buy links?

Not for ranking.

Google asks paid placements to use `rel="sponsored"`; Yandex warns that paid
links and link exchanges aimed at search engines interfere with trust and
relevance assessment. Buying packages from link exchanges, unmoderated
directories, or unrelated articles creates risk without proving product demand.

It can be rational to buy a sponsored article, newsletter placement, directory
listing, or creator review when all of these are true:

- the audience matches the target user;
- the placement can send real referral traffic;
- the link is disclosed/qualified correctly;
- success is measured by activated and paid users, not domain-rating metrics;
- there is a stop-loss and a comparable control channel.

Evaluate a placement as advertising, not as an SEO backlink.

## Russia-specific channel note for July 2026

Telegram advertising is currently a legally and operationally unstable channel
in Russia. FAS clarification described a transition period through the end of
2026, while access restrictions and advertising-law interpretation continue to
change. Yandex Direct still documents Telegram-channel placements, which makes
the environment visibly inconsistent.

Therefore:

- do not make Telegram the launch's primary paid channel;
- obtain a current advertising-law check immediately before any placement;
- prefer Yandex Search, compliant publisher placements, owned content, and
  direct research until the status is clearer;
- if a compliant test is approved, use automatic labeling, a registered
  advertiser, campaign records, and an explicit loss limit.

This note must be rechecked at execution time.

## Experiment template

Every paid or labor-intensive experiment gets a one-page record:

- hypothesis;
- audience and problem intent;
- landing page and message;
- channel and placement;
- dates and spend ceiling;
- primary conversion and expected value;
- minimum sample or maximum loss;
- UTM naming;
- results through activation, D7, purchase, and refund;
- decision: stop, iterate, or scale;
- qualitative observations.

Budget formula:

```text
experiment spend ceiling
  = maximum acceptable CAC × maximum paid conversions needed for the test
```

Do not select a budget from CPM or click price alone. Work backward from price,
gross margin, retention, refund rate, and acceptable payback.

## Channel scorecard

| Channel | First test | Success signal | Stop signal |
| --- | --- | --- | --- |
| Founder interviews/outreach | 30–50 qualified people | activation, clear value language, returns | users cannot explain or use the first amount |
| SEO guides | 6 problem-led pages | impressions → CTR → activation | impressions without relevant activation after content iteration |
| Yandex Search | exact/phrase high-intent queries | retained paid CAC within ceiling | clicks are broad, activation weak, or CAC exceeds ceiling |
| Publisher/newsletter | one small sponsored placement | qualified referral activation and assisted conversions | audience mismatch or traffic cannot be attributed |
| Creator partnership | one worked-example integration | trust, activation, code/link conversions | reach without product use |
| Referral | invite from retained users | lower CAC and equal/higher retention | spam, privacy complaints, low-quality invites |
| Product Hunt/launch sites | one coordinated ROW release | interviews, links, English activation | vanity traffic only; do not repeat as a core channel |

## Reporting cadence

Weekly during private/limited launch:

- cohort activation and time to value;
- D1/D7 returns;
- top setup failure reasons;
- landing query/CTA movement;
- checkout and restore failures;
- interviews and support themes.

Monthly after paid launch:

- MRR/ARR only if recurring billing exists;
- gross new paid, renewals, cancellations, refunds, chargebacks;
- voluntary and involuntary churn;
- retained paid users;
- CAC and payback by channel;
- contribution-margin LTV/CAC;
- support load and restore success;
- organic landing pages and queries that create activated users.

Do not report total installs as the headline metric.

## First 90-day commercial experiment

### Days 1–30

- decide first merchant region and paid-offer hypothesis;
- interview 10–15 target users;
- observe 10 first setups;
- publish landing, method, privacy, install, about, and first two guides;
- establish privacy-safe analytics and cohort definitions;
- recruit the first 30 activated testers.

### Days 31–60

- improve setup/message from observed failures;
- finish provider onboarding and entitlement sandbox;
- complete purchase, cancel, refund, and restore scripts;
- validate one Plus entitlement with monthly and annual billing in a limited cohort;
- interview every buyer and at least 10 non-buyers;
- publish two more intent-led guides.

### Days 61–90

- aim for 10 real purchases before broad traffic;
- run one small Yandex Search or publisher experiment;
- compare organic, direct, and paid cohorts through D7;
- compare monthly and annual intent, retention expectations, and recurring value;
- start ROW provider work only if the first market is operationally stable.

## Sources

- [Google guidance for sponsored links](https://developers.google.com/search/docs/crawling-indexing/qualify-outbound-links)
- [Yandex guidance on paid links and exchanges](https://yandex.ru/support/webmaster/ru/recommendations/links)
- [Yandex Direct conversion goals](https://yandex.ru/support/direct/en/strategies/priority-goals)
- [Yandex Direct performance evaluation](https://yandex.ru/support/direct/en/statistics/performance-stat-guide)
- [Google Ads policy note on paused ads in Russia](https://support.google.com/google-ads/answer/6149970)
- [FAS transition-period clarification reported from the official statement](https://base.garant.ru/413952580/)
- [Yandex Direct Telegram placement documentation](https://yandex.ru/support/direct/ru/efficiency/messengers-ads)
