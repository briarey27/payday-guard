import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'

import { Button } from '@/shared/ui/Button'
import { Checkbox } from '@/shared/ui/Checkbox'
import { Select } from '@/shared/ui/Select'
import { Tabs } from '@/shared/ui/Tabs'
import { TextInput } from '@/shared/ui/TextInput'
import { Eyebrow, Text } from '@/shared/ui/Typography'

describe('shared form controls', () => {
  it('renders accessible typography, fields, select, checkbox, button, and tabs', async () => {
    const user = userEvent.setup()
    const onTabChange = vi.fn()

    render(
      <>
        <Eyebrow>Daily check</Eyebrow>
        <Text muted>Local-only data</Text>
        <TextInput label="Amount" value="10" inputMode="decimal" onChange={() => undefined} />
        <Select
          label="Checkpoint type"
          value="inflow"
          onChange={() => undefined}
          options={[
            { label: 'Income', value: 'inflow' },
            { label: 'Payment', value: 'outflow' },
          ]}
        />
        <Checkbox label="Include today" checked onChange={() => undefined} />
        <Button>Save</Button>
        <Tabs
          ariaLabel="Check-in mode"
          value="safe"
          onValueChange={onTabChange}
          items={[
            { label: 'Safe', value: 'safe' },
            { label: 'Fast', value: 'fast' },
          ]}
        />
      </>,
    )

    expect(screen.getByText('Daily check')).toBeInTheDocument()
    expect(screen.getByLabelText('Amount')).toHaveValue('10')
    expect(screen.getByLabelText('Checkpoint type')).toHaveValue('inflow')
    expect(screen.getByLabelText('Include today')).toBeChecked()
    expect(screen.getByRole('button', { name: 'Save' })).toHaveAttribute('type', 'button')

    await user.click(screen.getByRole('tab', { name: 'Fast' }))

    expect(onTabChange).toHaveBeenCalledWith('fast')
    expect(screen.getByRole('tablist', { name: 'Check-in mode' })).toHaveAttribute(
      'aria-orientation',
      'horizontal',
    )
    expect(screen.getByRole('tab', { name: 'Safe' })).toHaveAttribute('aria-selected', 'true')

    const safeTab = screen.getByRole('tab', { name: 'Safe' })
    safeTab.focus()
    await user.keyboard('{ArrowRight}')
    expect(onTabChange).toHaveBeenLastCalledWith('fast')
    expect(screen.getByRole('tab', { name: 'Fast' })).toHaveFocus()
  })
})
