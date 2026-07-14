import type {
  GuidanceCampaign,
  GuidanceScheduleContext,
} from '@/features/guidance/guidance-types'
import {
  guidanceProgressId,
  SAFE_LIMIT_CAMPAIGN_ID,
  SAFE_LIMIT_CAMPAIGN_VERSION,
  SETUP_COMPLETED_MILESTONE_ID,
  SETUP_COMPLETED_MILESTONE_VERSION,
  WELCOME_CAMPAIGN_ID,
  WELCOME_CAMPAIGN_VERSION,
} from '@/shared/guidance'

export const GUIDANCE_CAMPAIGNS: GuidanceCampaign[] = [
  {
    id: WELCOME_CAMPAIGN_ID,
    version: WELCOME_CAMPAIGN_VERSION,
    kind: 'welcome',
    priority: 1000,
    trigger: 'first_launch',
    titleKey: 'guidance.welcome.title',
    bodyKey: 'guidance.welcome.body',
  },
  {
    id: SAFE_LIMIT_CAMPAIGN_ID,
    version: SAFE_LIMIT_CAMPAIGN_VERSION,
    kind: 'coachmark',
    priority: 900,
    trigger: 'setup_completed',
    titleKey: 'guidance.safeLimit.title',
    bodyKey: 'guidance.safeLimit.body',
    target: {
      surface: 'dashboard',
      anchor: 'dashboard.safe-limit',
    },
  },
]

function isCampaignEligible(
  campaign: GuidanceCampaign,
  context: GuidanceScheduleContext,
) {
  if (campaign.trigger === 'first_launch') {
    return context.setupIncomplete
  }

  if (campaign.trigger === 'setup_completed') {
    const setupProgress = context.progress.find(
      (entry) => entry.id === guidanceProgressId(SETUP_COMPLETED_MILESTONE_ID, SETUP_COMPLETED_MILESTONE_VERSION),
    )

    return !context.setupIncomplete && setupProgress?.status === 'completed'
  }

  return true
}

export function selectNextGuidanceCampaign(
  campaigns: GuidanceCampaign[],
  context: GuidanceScheduleContext,
) {
  const completedIds = new Set(context.progress.map((entry) => entry.id))

  return [...campaigns]
    .sort((left, right) => right.priority - left.priority)
    .find((campaign) => (
      !completedIds.has(guidanceProgressId(campaign.id, campaign.version)) &&
      isCampaignEligible(campaign, context)
    )) ?? null
}
