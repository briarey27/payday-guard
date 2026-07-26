import { describe, expect, it } from 'vitest'

import { DEFAULT_SETTINGS } from '@/domain/constants'
import { toSettingsDraft } from '@/features/settings/lib/settings-screen-model'

describe('settings screen model', () => {
  it('creates a draft only for editable settings', () => {
    const draft = toSettingsDraft({
      ...DEFAULT_SETTINGS,
      displayName: 'Alex',
      activePlanningTargetId: 'goal',
      theme: 'dark',
    })

    expect(draft).toMatchObject({
      calculationMode: 'simple',
      theme: 'dark',
    })
    expect(draft).not.toHaveProperty('displayName')
    expect(draft).not.toHaveProperty('activePlanningTargetId')
  })
})
