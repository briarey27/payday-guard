export const WELCOME_CAMPAIGN_ID = 'welcome'
export const WELCOME_CAMPAIGN_VERSION = 1
export const SAFE_LIMIT_CAMPAIGN_ID = 'safe-limit-intro'
export const SAFE_LIMIT_CAMPAIGN_VERSION = 1
export const SETUP_COMPLETED_MILESTONE_ID = 'setup-completed'
export const SETUP_COMPLETED_MILESTONE_VERSION = 1
export const ONBOARDING_PREFERENCES_MILESTONE_ID = 'onboarding-preferences'
export const ONBOARDING_PREFERENCES_MILESTONE_VERSION = 1

export function guidanceProgressId(campaignId: string, version: number) {
  return `${campaignId}@${version}`
}
