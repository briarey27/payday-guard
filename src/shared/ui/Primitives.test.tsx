import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'

import { Badge } from '@/shared/ui/Badge'
import { Button } from '@/shared/ui/Button'
import { Divider } from '@/shared/ui/Divider'
import { FileInput } from '@/shared/ui/FileInput'
import { Inline } from '@/shared/ui/Inline'
import { Notice } from '@/shared/ui/Notice'
import { Radio, RadioGroup } from '@/shared/ui/RadioGroup'
import { ScrollArea } from '@/shared/ui/ScrollArea'
import { Stack } from '@/shared/ui/Stack'
import { Card, Surface } from '@/shared/ui/Surface'
import { Typography } from '@/shared/ui/Typography'
import surfaceStyles from '@/shared/ui/Surface.module.css'

describe('shared UI primitives', () => {
  it('renders polymorphic typography without leaking styling props to the DOM', () => {
    render(
      <Typography as="h2" caps numeric size="title" tone="muted" truncate weight="bold">
        Next payday
      </Typography>,
    )

    const heading = screen.getByRole('heading', { level: 2, name: 'Next payday' })
    expect(heading).toBeInTheDocument()
    expect(heading).not.toHaveAttribute('caps')
    expect(heading).not.toHaveAttribute('numeric')
    expect(heading).not.toHaveAttribute('truncate')
  })

  it('supports native button props and exposes a disabled loading state', async () => {
    const user = userEvent.setup()
    const onClick = vi.fn()
    const { rerender } = render(<Button onClick={onClick}>Save plan</Button>)

    await user.click(screen.getByRole('button', { name: 'Save plan' }))
    expect(onClick).toHaveBeenCalledOnce()

    rerender(<Button loading loadingLabel="Saving plan" onClick={onClick}>Save plan</Button>)

    const loadingButton = screen.getByRole('button', { name: 'Saving plan' })
    expect(loadingButton).toBeDisabled()
    expect(loadingButton).toHaveAttribute('aria-busy', 'true')
    expect(loadingButton).not.toHaveAttribute('loading')
  })

  it('renders semantic surfaces, feedback, badges, and layout primitives', () => {
    render(
      <Stack gap="sm">
        <Card><Typography>Card content</Typography></Card>
        <Surface as="section" aria-label="Soft surface" tone="soft">Surface content</Surface>
        <Notice title="Balance updated" tone="success">Stored on this device.</Notice>
        <Inline><Badge dot tone="warning">Review</Badge><Divider orientation="vertical" /></Inline>
        <ScrollArea aria-label="Scrollable history">History</ScrollArea>
      </Stack>,
    )

    expect(screen.getByText('Card content').closest('article')).toHaveClass(surfaceStyles['padding-sm'])
    expect(screen.getByRole('region', { name: 'Soft surface' })).toBeInTheDocument()
    expect(screen.getByText('Balance updated')).toBeInTheDocument()
    expect(screen.getByText('Review')).toBeInTheDocument()
    expect(screen.getByRole('separator')).toHaveAttribute('aria-orientation', 'vertical')
    expect(screen.getByLabelText('Scrollable history')).toHaveAttribute('tabindex', '0')
  })

  it('connects radio and file-input labels to native controls', async () => {
    const user = userEvent.setup()
    render(
      <>
        <RadioGroup legend="Planning mode">
          <Radio label="Until payday" name="mode" value="payday" />
          <Radio label="Fixed horizon" name="mode" value="fixed" />
        </RadioGroup>
        <FileInput accept="text/csv" label="Import backup" />
      </>,
    )

    await user.click(screen.getByLabelText('Fixed horizon'))
    expect(screen.getByLabelText('Fixed horizon')).toBeChecked()

    const file = new File(['date,amount'], 'backup.csv', { type: 'text/csv' })
    const input = screen.getByLabelText('Import backup')
    await user.upload(input, file)
    expect((input as HTMLInputElement).files).toHaveLength(1)
    expect((input as HTMLInputElement).files?.[0]).toBe(file)
  })
})
