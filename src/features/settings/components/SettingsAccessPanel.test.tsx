import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'

import type { AccessApiClient } from '@/app/access/access-api'
import {
  applyAccessSession,
  ANONYMOUS_ACCESS_STATE,
  useAccessStore,
} from '@/app/access/access-store'
import { SettingsAccessPanel } from '@/features/settings/components/SettingsAccessPanel'
import { LocaleProvider } from '@/shared/i18n/LocaleProvider'

function createClient(overrides: Partial<AccessApiClient> = {}): AccessApiClient {
  return {
    getSession: vi.fn().mockResolvedValue({
      entitlement: null,
      user: null,
    }),
    requestEmailCode: vi.fn().mockResolvedValue(undefined),
    signOut: vi.fn().mockResolvedValue(undefined),
    verifyEmailCode: vi.fn(),
    ...overrides,
  }
}

function renderPanel(client: AccessApiClient | null) {
  return render(
    <LocaleProvider locale="en">
      <SettingsAccessPanel client={client} />
    </LocaleProvider>,
  )
}

describe('SettingsAccessPanel', () => {
  afterEach(() => {
    useAccessStore.setState(ANONYMOUS_ACCESS_STATE, true)
  })

  it('honestly shows that email activation is unavailable without an API URL', () => {
    renderPanel(null)

    expect(screen.getByText('Email activation is not connected yet')).toBeVisible()
    expect(screen.getByText('Free')).toBeVisible()
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument()
  })

  it('requests a code and activates Full from the verified session', async () => {
    const user = userEvent.setup()
    const session = {
      entitlement: {
        expiresAt: '2026-09-01T00:00:00.000Z',
        status: 'active',
        tier: 'full',
      },
      user: {
        email: 'alex@example.com',
        id: 'user-1',
      },
    } as const
    const client = createClient({
      verifyEmailCode: vi.fn().mockResolvedValue(session),
    })

    renderPanel(client)

    await user.type(screen.getByLabelText('Email'), 'alex@example.com')
    await user.click(screen.getByRole('button', { name: 'Send code' }))

    expect(client.requestEmailCode).toHaveBeenCalledWith('alex@example.com')
    expect(await screen.findByText('Check your email')).toBeVisible()

    await user.type(screen.getByLabelText('Email code'), '123456')
    await user.click(screen.getByRole('button', { name: 'Confirm code' }))

    await waitFor(() => {
      expect(client.verifyEmailCode).toHaveBeenCalledWith('alex@example.com', '123456')
      expect(screen.getByText('Full')).toBeVisible()
    })
    expect(screen.getByText('alex@example.com')).toBeVisible()
    expect(screen.getByText('Full is active for this account.')).toBeVisible()
  })

  it('signs out without deleting the local workspace', async () => {
    const user = userEvent.setup()
    const client = createClient()

    applyAccessSession({
      entitlement: {
        expiresAt: null,
        status: 'active',
        tier: 'full',
      },
      user: {
        email: 'alex@example.com',
        id: 'user-1',
      },
    })
    renderPanel(client)

    await user.click(screen.getByRole('button', { name: 'Sign out' }))

    await waitFor(() => {
      expect(client.signOut).toHaveBeenCalledOnce()
      expect(screen.getByLabelText('Email')).toBeVisible()
    })
    expect(useAccessStore.getState()).toMatchObject({
      identityStatus: 'anonymous',
      tier: 'free',
    })
  })
})
