# Onboarding and feature guidance

## Purpose

The guidance system introduces the app on a genuine first launch and can point
out new features without coupling presentation logic to financial calculations.
Only one guidance campaign may be visible at a time.

## Current sequence and campaign schedule

Campaign definitions live in
`src/features/guidance/guidance-campaigns.ts`. A campaign has a stable id, a
version, a priority, a semantic trigger, localized content keys, and an optional
target.

Supported triggers are:

- `first_launch`: shown while initial setup is incomplete;
- `setup_completed`: shown only after the setup workflow records its completion
  milestone;
- `app_ready`: available for future release or feature-availability campaigns.

Increasing a campaign version makes the new version eligible even if an older
version was dismissed. Existing users are migrated with the first-launch
campaigns already resolved, so an application update does not replay initial
onboarding.

The implemented first-run sequence is deliberately ordered:

1. the welcome animation settles and stays visible until the user chooses
   **Let's get started**;
2. a non-dismissible preferences sheet asks only for English/Russian language
   and light/dark theme;
3. saving those preferences records the `onboarding-preferences@1` milestone
   and reveals a financial setup form with only the current balance field and a
   note that recurring income and obligations can be configured on Events.

The preferences step applies only while financial setup is incomplete. Users
who have already completed setup are not interrupted by this milestone. After
setup, the current `safe-limit-intro@1` coachmark points to the Dashboard hero.

## Targets and coordinates

Targets use globally unique, language-independent DOM anchors such as:

```tsx
<article data-guide-anchor="dashboard.safe-limit" />
```

Campaigns store the target surface and anchor id, never screen coordinates. The
controller activates the surface, waits for the horizontal workspace to settle,
finds the anchor, scrolls it into view, and waits for its rectangle to stabilize.
The portal overlay then derives viewport coordinates with
`getBoundingClientRect()`.

The overlay remeasures on target resize, window or visual viewport resize, and
captured scroll events. Placement is calculated by a pure function that prefers
the space below the target, falls back to the top or sides, and clamps the card
inside the viewport.

## Overlay behavior

The overlay is rendered into `document.body`, outside the transformed workspace
track. It blocks underlying pointer and keyboard interaction, highlights the
target visually, focuses the explicit Close button, supports Escape, and
restores focus when dismissed. Smooth scrolling and animation are reduced when
the user prefers reduced motion.

## Persistence

`guidanceProgress` is a Dexie table keyed by `campaignId@version`. It stores only
completed or dismissed presentation state. Guidance progress is device-local:

- full app reset clears it and makes onboarding eligible again;
- JSON import preserves the current device's guidance progress;
- JSON and CSV exports omit it because it is not financial user data.

Closing a coachmark records `dismissed`. Choosing the welcome start action or
finishing a workflow milestone records `completed`.
