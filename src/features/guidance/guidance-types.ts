import type { GuidanceProgress } from '@/domain/types'

export type GuidanceSurface = 'dashboard' | 'forecast' | 'events' | 'settings' | 'history'
export type GuidanceTrigger = 'app_ready' | 'first_launch' | 'setup_completed'

interface GuidanceCampaignBase {
  id: string
  version: number
  priority: number
  trigger: GuidanceTrigger
  titleKey: string
  bodyKey: string
}

export interface WelcomeCampaign extends GuidanceCampaignBase {
  kind: 'welcome'
}

export interface CoachmarkCampaign extends GuidanceCampaignBase {
  kind: 'coachmark'
  target: {
    surface: GuidanceSurface
    anchor: string
  }
}

export type GuidanceCampaign = WelcomeCampaign | CoachmarkCampaign

export interface GuidanceScheduleContext {
  progress: GuidanceProgress[]
  setupIncomplete: boolean
}
