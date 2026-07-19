import { describe, expect, it } from 'vitest'

import {
  GUIDANCE_CAMPAIGNS,
  needsOnboardingPreferences,
  selectNextGuidanceCampaign,
} from '@/features/guidance/guidance-campaigns'
import {
  guidanceProgressId,
  ONBOARDING_PREFERENCES_MILESTONE_ID,
  ONBOARDING_PREFERENCES_MILESTONE_VERSION,
  SETUP_COMPLETED_MILESTONE_ID,
  SETUP_COMPLETED_MILESTONE_VERSION,
  WELCOME_CAMPAIGN_ID,
  WELCOME_CAMPAIGN_VERSION,
} from '@/shared/guidance'

describe('guidance schedule', () => {
  it('starts with the welcome campaign during incomplete setup', () => {
    expect(selectNextGuidanceCampaign(GUIDANCE_CAMPAIGNS, {
      progress: [],
      setupIncomplete: true,
    })?.id).toBe('welcome')
  })

  it('shows the safe-limit coachmark after welcome and setup completion', () => {
    expect(selectNextGuidanceCampaign(GUIDANCE_CAMPAIGNS, {
      progress: [WELCOME_CAMPAIGN_ID, SETUP_COMPLETED_MILESTONE_ID].map((campaignId) => ({
        id: guidanceProgressId(campaignId, campaignId === WELCOME_CAMPAIGN_ID
          ? WELCOME_CAMPAIGN_VERSION
          : SETUP_COMPLETED_MILESTONE_VERSION),
        campaignId,
        version: campaignId === WELCOME_CAMPAIGN_ID
          ? WELCOME_CAMPAIGN_VERSION
          : SETUP_COMPLETED_MILESTONE_VERSION,
        status: 'completed' as const,
        shownAt: '2026-07-14T10:00:00.000Z',
        updatedAt: '2026-07-14T10:00:00.000Z',
      })),
      setupIncomplete: false,
    })?.id).toBe('safe-limit-intro')
  })

  it('does not repeat a dismissed campaign', () => {
    const progress = GUIDANCE_CAMPAIGNS.map((campaign) => ({
      id: guidanceProgressId(campaign.id, campaign.version),
      campaignId: campaign.id,
      version: campaign.version,
      status: 'dismissed' as const,
      shownAt: '2026-07-14T10:00:00.000Z',
      updatedAt: '2026-07-14T10:00:00.000Z',
    }))

    expect(selectNextGuidanceCampaign(GUIDANCE_CAMPAIGNS, {
      progress,
      setupIncomplete: false,
    })).toBeNull()
  })

  it('requires preferences after welcome and before incomplete setup', () => {
    const welcomeProgress = [{
      id: guidanceProgressId(WELCOME_CAMPAIGN_ID, WELCOME_CAMPAIGN_VERSION),
      campaignId: WELCOME_CAMPAIGN_ID,
      version: WELCOME_CAMPAIGN_VERSION,
      status: 'completed' as const,
      shownAt: '2026-07-14T10:00:00.000Z',
      updatedAt: '2026-07-14T10:00:00.000Z',
    }]

    expect(needsOnboardingPreferences(welcomeProgress, true)).toBe(true)
    expect(needsOnboardingPreferences(welcomeProgress, false)).toBe(false)

    expect(needsOnboardingPreferences([
      ...welcomeProgress,
      {
        id: guidanceProgressId(
          ONBOARDING_PREFERENCES_MILESTONE_ID,
          ONBOARDING_PREFERENCES_MILESTONE_VERSION,
        ),
        campaignId: ONBOARDING_PREFERENCES_MILESTONE_ID,
        version: ONBOARDING_PREFERENCES_MILESTONE_VERSION,
        status: 'completed',
        shownAt: '2026-07-14T10:01:00.000Z',
        updatedAt: '2026-07-14T10:01:00.000Z',
      },
    ], true)).toBe(false)
  })
})
