# Payday Guard Documentation

These documents describe the current implemented MVP. Historical build prompts
and completed delivery plans are intentionally not kept as active
documentation; Git history remains the archive for them.

The product direction is check-in-first, not expense-tracking-first. The app
answers:

> How much can the user safely spend today while preserving known obligations,
> the configured buffer, and the active planning target across the calculation
> horizon?

## Topic ownership

Each topic has one owner. Supporting documents may link to a rule, but should
not restate its formula or data contract.

| Topic | Owner document |
| --- | --- |
| Product purpose, audience, and non-goals | [Product vision](./vision.md) |
| Implemented MVP boundary and screens | [MVP scope](./mvp-scope.md) |
| Persisted entities and field semantics | [Domain model](./domain-model.md) |
| Safe-to-spend, forecast, risk, check-in, correction, and affordability rules | [Calculation rules](./calculation-rules.md) |
| Interaction, copy, navigation, and accessibility principles | [UX principles](./ux-principles.md) |
| Application architecture, storage, backup, and testing decisions | [Technical decisions](./technical-decisions.md) |
| Presentation primitives and design tokens | [UI system](./ui-system.md) |
| First-launch and coachmark behavior | [Guidance system](./guidance-system.md) |
| Manual product verification | [Manual QA](./manual-qa.md) |
| VPS release, TLS, service, and database operations | [Deployment runbook](../deploy/README.md) |

## Planning proposals

The documents below describe possible post-MVP work. They are proposals, not
implemented product contracts. A proposal must be accepted and reflected in the
owner documents above before it changes application behavior.

| Planning topic | Proposal document |
| --- | --- |
| Publication sequence and commercial launch gates | [Release and commercialization plan](./release-and-commercialization-plan.md) |
| Landing-page message, content, SEO, and install journey | [Landing and SEO brief](./landing-and-seo-brief.md) |
| Optional identity, purchase recovery, billing, and regions | [Identity, billing, and regions](./identity-billing-and-regions.md) |
| First-customer acquisition, experiments, and metrics | [Acquisition and metrics](./acquisition-and-metrics.md) |
| Free/Full capabilities, identity, and offline entitlement | [Access tiers and entitlements](./access-tiers-and-entitlements.md) |

## Conflict rule

Use the owner document for the topic in question. For example,
`calculation-rules.md` owns a formula even when `mvp-scope.md` summarizes the
feature. If implementation or tests disagree with an owner document, treat that
as a product-contract mismatch: do not silently invent a third behavior. Update
the rule, its tests, and affected documentation together after the intended
behavior is confirmed.

## Core product model

1. The user establishes a real balance and planned financial events.
2. The engine calculates one safe daily amount across the protected horizon.
3. In simple mode the user gives one approximate daily check-in; in detailed
   mode they record individual purchases.
4. A later balance correction resets accumulated estimation drift.
5. A purchase can be simulated before it is saved as an expense.

Amounts are unitless numbers. The app neither stores nor displays currency
symbols or currency codes; the user must enter all values consistently in the
same unit.

Do not turn the product into a classic budgeting dashboard. Categories,
statistics, and itemized expenses remain secondary to the daily guardrail.
