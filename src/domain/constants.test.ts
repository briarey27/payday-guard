import { describe, expect, it } from 'vitest'

import { SYSTEM_CATEGORIES } from '@/domain/constants'

describe('system expense categories', () => {
  it('keeps stable ids while exposing the revised detailed-expense catalog', () => {
    expect(SYSTEM_CATEGORIES.map((category) => category.id)).toEqual([
      'groceries',
      'transport',
      'fun',
      'household',
      'work_lunch',
      'sport',
      'beauty',
      'impulse',
      'other',
    ])
    expect(SYSTEM_CATEGORIES).toEqual(expect.arrayContaining([
      expect.objectContaining({ id: 'work_lunch', kind: 'essential', name: 'Lunch' }),
      expect.objectContaining({ id: 'sport', kind: 'optional' }),
      expect.objectContaining({ id: 'beauty', kind: 'optional', name: 'Beauty' }),
      expect.objectContaining({ id: 'impulse', kind: 'harmful', name: 'Habits' }),
    ]))
  })
})
