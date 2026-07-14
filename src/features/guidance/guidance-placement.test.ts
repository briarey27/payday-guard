import { describe, expect, it } from 'vitest'

import { calculateCoachmarkLayout } from '@/features/guidance/guidance-placement'

const viewport = { height: 640, left: 0, top: 0, width: 360 }
const bubble = { height: 140, width: 280 }

describe('coachmark placement', () => {
  it('prefers space below the target and keeps the bubble inside the viewport', () => {
    const layout = calculateCoachmarkLayout({
      bottom: 180,
      height: 80,
      left: 20,
      right: 340,
      top: 100,
      width: 320,
    }, bubble, viewport)

    expect(layout.placement).toBe('bottom')
    expect(layout.left).toBe(40)
    expect(layout.top).toBe(198)
  })

  it('places the bubble above a target near the bottom edge', () => {
    const layout = calculateCoachmarkLayout({
      bottom: 600,
      height: 80,
      left: 80,
      right: 280,
      top: 520,
      width: 200,
    }, bubble, viewport)

    expect(layout.placement).toBe('top')
    expect(layout.top).toBe(362)
  })
})
