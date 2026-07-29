import type { FinancialCheckpoint } from '@/domain/types'

export type AccessTier = 'free' | 'full'

export interface ProductCapabilities {
  activeFinancialEventLimit: number | null
  canConfigureAdvancedRules: boolean
  canUseDetailedTracking: boolean
}

export const FREE_ACTIVE_FINANCIAL_EVENT_LIMIT = 5

const FREE_CAPABILITIES: ProductCapabilities = {
  activeFinancialEventLimit: FREE_ACTIVE_FINANCIAL_EVENT_LIMIT,
  canConfigureAdvancedRules: false,
  canUseDetailedTracking: false,
}

const FULL_CAPABILITIES: ProductCapabilities = {
  activeFinancialEventLimit: null,
  canConfigureAdvancedRules: true,
  canUseDetailedTracking: true,
}

export function getProductCapabilities(tier: AccessTier): ProductCapabilities {
  return tier === 'full' ? FULL_CAPABILITIES : FREE_CAPABILITIES
}

export function getActiveFinancialEventCount(checkpoints: FinancialCheckpoint[]) {
  return checkpoints.filter((checkpoint) => checkpoint.status !== 'archived').length
}

export function canActivateFinancialEvent(
  checkpoints: FinancialCheckpoint[],
  tier: AccessTier,
  checkpointId?: string,
) {
  const limit = getProductCapabilities(tier).activeFinancialEventLimit

  if (limit === null) {
    return true
  }

  const activeCountWithoutCurrent = checkpoints.filter(
    (checkpoint) => checkpoint.id !== checkpointId && checkpoint.status !== 'archived',
  ).length

  return activeCountWithoutCurrent < limit
}
