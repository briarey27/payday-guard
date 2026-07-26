import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'

import { Button } from '@/shared/ui/Button'
import { Checkbox } from '@/shared/ui/Checkbox'
import { Select } from '@/shared/ui/Select'
import { Slider } from '@/shared/ui/Slider'
import { Tabs } from '@/shared/ui/Tabs'
import { TextInput } from '@/shared/ui/TextInput'
import { Eyebrow, Text } from '@/shared/ui/Typography'

describe('shared form controls', () => {
  it('renders accessible typography, fields, select, checkbox, button, and tabs', async () => {
    const user = userEvent.setup()
    const onSliderChange = vi.fn()
    const onTabChange = vi.fn()

    render(
      <>
        <Eyebrow>Daily check</Eyebrow>
        <Text muted>Local-only data</Text>
        <TextInput aria-invalid label="Amount" value="10" inputMode="decimal" onChange={() => undefined} />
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
        <Slider
          endLabel="60"
          label="Approximate spending"
          max={60}
          min={0}
          startLabel="0"
          value={20}
          valueLabel="20"
          onChange={onSliderChange}
        />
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
    expect(screen.getByLabelText('Amount')).toHaveAttribute('aria-invalid', 'true')
    expect(screen.getByLabelText('Checkpoint type')).toHaveValue('inflow')
    expect(screen.getByLabelText('Include today')).toBeChecked()
    expect(screen.getByRole('slider', { name: 'Approximate spending' })).toHaveValue('20')
    expect(screen.getByRole('slider', { name: 'Approximate spending' })).toHaveAttribute('max', '60')
    expect(screen.getByRole('button', { name: 'Save' })).toHaveAttribute('type', 'button')

    fireEvent.change(screen.getByRole('slider', { name: 'Approximate spending' }), {
      target: { value: '25' },
    })
    expect(onSliderChange).toHaveBeenCalled()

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
