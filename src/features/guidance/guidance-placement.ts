export type CoachmarkPlacement = 'bottom' | 'left' | 'right' | 'top'

export interface BoxRect {
  bottom: number
  height: number
  left: number
  right: number
  top: number
  width: number
}

export interface ViewportRect {
  height: number
  left: number
  top: number
  width: number
}

export interface CoachmarkLayout {
  arrowOffset: number
  left: number
  placement: CoachmarkPlacement
  top: number
}

const VIEWPORT_MARGIN = 16
const TARGET_GAP = 18
const ARROW_EDGE_GUARD = 24

function clamp(value: number, minimum: number, maximum: number) {
  return Math.min(Math.max(value, minimum), Math.max(minimum, maximum))
}

export function calculateCoachmarkLayout(
  target: BoxRect,
  bubble: Pick<BoxRect, 'height' | 'width'>,
  viewport: ViewportRect,
): CoachmarkLayout {
  const viewportRight = viewport.left + viewport.width
  const viewportBottom = viewport.top + viewport.height
  const spaces: Record<CoachmarkPlacement, number> = {
    bottom: viewportBottom - target.bottom,
    top: target.top - viewport.top,
    right: viewportRight - target.right,
    left: target.left - viewport.left,
  }
  const required: Record<CoachmarkPlacement, number> = {
    bottom: bubble.height + TARGET_GAP + VIEWPORT_MARGIN,
    top: bubble.height + TARGET_GAP + VIEWPORT_MARGIN,
    right: bubble.width + TARGET_GAP + VIEWPORT_MARGIN,
    left: bubble.width + TARGET_GAP + VIEWPORT_MARGIN,
  }
  const preferredOrder: CoachmarkPlacement[] = ['bottom', 'top', 'right', 'left']
  const placement = preferredOrder.find((candidate) => spaces[candidate] >= required[candidate])
    ?? preferredOrder.reduce((best, candidate) => (
      spaces[candidate] > spaces[best] ? candidate : best
    ), preferredOrder[0])
  const targetCenterX = target.left + target.width / 2
  const targetCenterY = target.top + target.height / 2

  if (placement === 'bottom' || placement === 'top') {
    const left = clamp(
      targetCenterX - bubble.width / 2,
      viewport.left + VIEWPORT_MARGIN,
      viewportRight - bubble.width - VIEWPORT_MARGIN,
    )
    const top = placement === 'bottom'
      ? target.bottom + TARGET_GAP
      : target.top - bubble.height - TARGET_GAP

    return {
      placement,
      left,
      top,
      arrowOffset: clamp(targetCenterX - left, ARROW_EDGE_GUARD, bubble.width - ARROW_EDGE_GUARD),
    }
  }

  const top = clamp(
    targetCenterY - bubble.height / 2,
    viewport.top + VIEWPORT_MARGIN,
    viewportBottom - bubble.height - VIEWPORT_MARGIN,
  )
  const left = placement === 'right'
    ? target.right + TARGET_GAP
    : target.left - bubble.width - TARGET_GAP

  return {
    placement,
    left,
    top,
    arrowOffset: clamp(targetCenterY - top, ARROW_EDGE_GUARD, bubble.height - ARROW_EDGE_GUARD),
  }
}

export function toBoxRect(rect: DOMRect | DOMRectReadOnly): BoxRect {
  return {
    bottom: rect.bottom,
    height: rect.height,
    left: rect.left,
    right: rect.right,
    top: rect.top,
    width: rect.width,
  }
}
