import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'

import { Icon, type IconName } from '@/shared/ui/Icon'
import { IconButton } from '@/shared/ui/IconButton'

const iconNames: IconName[] = [
  'settings',
  'history',
  'target',
  'arrow-in',
  'arrow-out',
  'edit',
  'archive',
  'delete',
  'undo',
  'chevron-down',
  'close',
  'plus',
  'question',
  'drag',
]

describe('Icon', () => {
  it('renders every icon as a decorative current-color mask without inline SVG', () => {
    const { container } = render(
      <>
        {iconNames.map((name) => <Icon data-testid={`icon-${name}`} key={name} name={name} />)}
      </>,
    )

    expect(container.querySelector('svg')).not.toBeInTheDocument()
    expect(container.querySelector('img')).not.toBeInTheDocument()

    for (const name of iconNames) {
      expect(screen.getByTestId(`icon-${name}`)).toHaveAttribute('aria-hidden', 'true')
    }
  })

  it('supports an explicit accessible override and token-based size', () => {
    render(<Icon aria-hidden={false} aria-label="Settings" name="settings" size="lg" />)

    const icon = screen.getByLabelText('Settings')
    expect(icon).toHaveAttribute('aria-hidden', 'false')
    expect(icon.className).toContain('sizeLg')
  })
})

describe('IconButton', () => {
  it('provides an accessible label while keeping the icon decorative', async () => {
    const user = userEvent.setup()
    const onClick = vi.fn()

    render(<IconButton label="Delete payment" name="delete" onClick={onClick} />)

    const button = screen.getByRole('button', { name: 'Delete payment' })
    expect(button).toHaveAttribute('type', 'button')
    expect(button.querySelector('[aria-hidden="true"]')).toBeInTheDocument()

    await user.click(button)
    expect(onClick).toHaveBeenCalledOnce()
  })
})
