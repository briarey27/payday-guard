import { describe, expect, it } from 'vitest'

import { SYSTEM_CATEGORIES } from '@/domain/constants'

describe('system expense categories', () => {
  it('keeps stable ids while exposing the revised detailed-expense catalog', () => {
    expect(SYSTEM_CATEGORIES.map((category) => category.id)).toEqual([
      'groceries',
      'transport',
      'fun',
      'household',
      'takeout',
      'work_lunch',
      'sport',
      'impulse',
      'other',
    ])
    expect(SYSTEM_CATEGORIES).toEqual(expect.arrayContaining([
      expect.objectContaining({ id: 'work_lunch', kind: 'essential' }),
      expect.objectContaining({ id: 'sport', kind: 'optional' }),
      expect.objectContaining({ id: 'impulse', kind: 'harmful', name: 'Habits' }),
    ]))
  })
})
