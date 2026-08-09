import { type FormEvent, useState } from 'react'

import {
  type AccessApiClient,
  getConfiguredAccessApiClient,
} from '@/app/access/access-api'
import {
  accessStoreSelectors,
  applyAccessSession,
  clearAccessSession,
  useAccessStore,
} from '@/app/access/access-store'
import { refreshAccessSession } from '@/app/access/useAccessSessionBootstrap'
import { useI18n } from '@/shared/i18n/useI18n'
import { Badge } from '@/shared/ui/Badge'
import { Button } from '@/shared/ui/Button'
import { Checkbox } from '@/shared/ui/Checkbox'
import { Inline } from '@/shared/ui/Inline'
import { Notice } from '@/shared/ui/Notice'
import { Stack } from '@/shared/ui/Stack'
import { Card } from '@/shared/ui/Surface'
import { TextInput } from '@/shared/ui/TextInput'
import { Eyebrow, Typography } from '@/shared/ui/Typography'

type PendingAction = 'request-code' | 'verify-code' | 'request-plus-beta' | 'refresh' | 'sign-out' | null

interface SettingsAccessPanelProps {
  client?: AccessApiClient | null
}

function isLikelyEmail(value: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)
}

export function SettingsAccessPanel({
  client = getConfiguredAccessApiClient(),
}: SettingsAccessPanelProps) {
  const { t } = useI18n()
  const email = useAccessStore(accessStoreSelectors.email)
  const identityStatus = useAccessStore(accessStoreSelectors.identityStatus)
  const sessionStatus = useAccessStore(accessStoreSelectors.sessionStatus)
  const tier = useAccessStore(accessStoreSelectors.tier)
  const [emailInput, setEmailInput] = useState('')
  const [requestedEmail, setRequestedEmail] = useState('')
  const [codeInput, setCodeInput] = useState('')
  const [codeRequested, setCodeRequested] = useState(false)
  const [requestPlusBetaAfterSignIn, setRequestPlusBetaAfterSignIn] = useState(false)
  const [plusBetaRequestSent, setPlusBetaRequestSent] = useState(false)
  const [errorKey, setErrorKey] = useState<string | null>(null)
  const [pendingAction, setPendingAction] = useState<PendingAction>(null)
  const isFull = tier === 'full'

  async function handleRequestCode(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const normalizedEmail = emailInput.trim()

    if (!client || !isLikelyEmail(normalizedEmail)) {
      setErrorKey('settings.access.emailInvalid')
      return
    }

    setErrorKey(null)
    setPendingAction('request-code')

    try {
      await client.requestEmailCode(normalizedEmail)
      setRequestedEmail(normalizedEmail)
      setCodeInput('')
      setCodeRequested(true)
    } catch {
      setErrorKey('settings.access.requestFailed')
    } finally {
      setPendingAction(null)
    }
  }

  async function handleVerifyCode(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const normalizedCode = codeInput.trim()

    if (!client || normalizedCode.length < 4) {
      setErrorKey('settings.access.codeInvalid')
      return
    }

    setErrorKey(null)
    try {
      setPendingAction('verify-code')
      applyAccessSession(await client.verifyEmailCode(requestedEmail, normalizedCode))
      setCodeInput('')
      setCodeRequested(false)
    } catch {
      setErrorKey('settings.access.verifyFailed')
      setPendingAction(null)
      return
    }

    if (requestPlusBetaAfterSignIn) {
      try {
        setPendingAction('request-plus-beta')
        await client.requestPlusBetaAccess()
        setPlusBetaRequestSent(true)
        setRequestPlusBetaAfterSignIn(false)
      } catch {
        setErrorKey('settings.access.plusBetaRequestFailed')
      }
    }

    setPendingAction(null)
  }

  async function handlePlusBetaRequest() {
    if (!client) {
      return
    }

    setErrorKey(null)
    setPendingAction('request-plus-beta')

    try {
      await client.requestPlusBetaAccess()
      setPlusBetaRequestSent(true)
    } catch {
      setErrorKey('settings.access.plusBetaRequestFailed')
    } finally {
      setPendingAction(null)
    }
  }

  async function handleRefresh() {
    if (!client) {
      return
    }

    setErrorKey(null)
    setPendingAction('refresh')

    try {
      await refreshAccessSession(client)
    } catch {
      setErrorKey('settings.access.refreshFailed')
    } finally {
      setPendingAction(null)
    }
  }

  async function handleSignOut() {
    if (!client) {
      return
    }

    setErrorKey(null)
    setPendingAction('sign-out')

    try {
      await client.signOut()
      clearAccessSession()
      setEmailInput('')
      setRequestedEmail('')
      setCodeInput('')
      setCodeRequested(false)
      setRequestPlusBetaAfterSignIn(false)
      setPlusBetaRequestSent(false)
    } catch {
      setErrorKey('settings.access.signOutFailed')
    } finally {
      setPendingAction(null)
    }
  }

  return (
    <Card padding="md" tone="soft">
      <Stack gap="md">
        <Inline align="start" justify="between" wrap>
          <Stack gap="xs">
            <Eyebrow>{t('settings.access.eyebrow')}</Eyebrow>
            <Typography as="h2" size="title" weight="semibold">
              {t('settings.access.title')}
            </Typography>
          </Stack>
          <Badge dot={isFull} tone={isFull ? 'success' : 'neutral'}>
            {t(isFull ? 'settings.access.tierFull' : 'settings.access.tierFree')}
          </Badge>
        </Inline>

        {!client ? (
          <Notice title={t('settings.access.notConfiguredTitle')}>
            <Typography tone="muted">{t('settings.access.notConfiguredDescription')}</Typography>
          </Notice>
        ) : identityStatus === 'authenticated' ? (
          <Stack gap="md">
            <Stack gap="xs">
              <Typography weight="semibold">{email}</Typography>
              <Typography tone="muted">
                {t(isFull ? 'settings.access.fullDescription' : 'settings.access.freeDescription')}
              </Typography>
            </Stack>

            {sessionStatus === 'error' ? (
              <Notice tone="warning">
                <Typography>{t('settings.access.sessionUnavailable')}</Typography>
              </Notice>
            ) : null}

            {errorKey ? (
              <Notice tone="danger">
                <Typography>{t(errorKey)}</Typography>
              </Notice>
            ) : null}

            {!isFull ? (
              plusBetaRequestSent ? (
                <Notice title={t('settings.access.plusBetaRequestSentTitle')} tone="success">
                  <Typography>{t('settings.access.plusBetaRequestSentDescription')}</Typography>
                </Notice>
              ) : (
                <Notice title={t('settings.access.plusBetaRequestTitle')}>
                  <Stack gap="sm">
                    <Typography>{t('settings.access.plusBetaRequestDescription')}</Typography>
                    <Button
                      fullWidth
                      loading={pendingAction === 'request-plus-beta'}
                      loadingLabel={t('settings.access.plusBetaRequestSending')}
                      onClick={() => void handlePlusBetaRequest()}
                      size="sm"
                    >
                      {t('settings.access.plusBetaRequestAction')}
                    </Button>
                  </Stack>
                </Notice>
              )
            ) : null}

            <Inline gap="sm" wrap>
              <Button
                loading={pendingAction === 'refresh'}
                loadingLabel={t('settings.access.checking')}
                onClick={() => void handleRefresh()}
                variant="secondary"
              >
                {t('settings.access.refresh')}
              </Button>
              <Button
                loading={pendingAction === 'sign-out'}
                loadingLabel={t('settings.access.signingOut')}
                onClick={() => void handleSignOut()}
                variant="ghost"
              >
                {t('settings.access.signOut')}
              </Button>
            </Inline>
          </Stack>
        ) : codeRequested ? (
          <form noValidate onSubmit={(event) => void handleVerifyCode(event)}>
            <Stack gap="md">
              <Notice title={t('settings.access.codeSentTitle')}>
                <Typography>{t('settings.access.codeSentDescription')}</Typography>
              </Notice>
              <TextInput
                autoComplete="one-time-code"
                autoFocus
                error={errorKey ? t(errorKey) : undefined}
                inputMode="numeric"
                label={t('settings.access.codeLabel')}
                maxLength={8}
                onChange={(event) => setCodeInput(event.target.value)}
                placeholder={t('settings.access.codePlaceholder')}
                value={codeInput}
              />
              <Button
                fullWidth
                loading={pendingAction === 'verify-code'}
                loadingLabel={t('settings.access.verifying')}
                type="submit"
              >
                {t('settings.access.verify')}
              </Button>
              <Button
                fullWidth
                onClick={() => {
                  setCodeRequested(false)
                  setCodeInput('')
                  setErrorKey(null)
                }}
                variant="ghost"
              >
                {t('settings.access.useAnotherEmail')}
              </Button>
            </Stack>
          </form>
        ) : (
          <form noValidate onSubmit={(event) => void handleRequestCode(event)}>
            <Stack gap="md">
              <Typography tone="muted">{t('settings.access.anonymousDescription')}</Typography>
              <TextInput
                autoComplete="email"
                error={errorKey ? t(errorKey) : undefined}
                label={t('settings.access.emailLabel')}
                onChange={(event) => setEmailInput(event.target.value)}
                placeholder={t('settings.access.emailPlaceholder')}
                type="email"
                value={emailInput}
              />
              <Stack gap="xs">
                <Checkbox
                  checked={requestPlusBetaAfterSignIn}
                  label={t('settings.access.plusBetaRequestCheckbox')}
                  onChange={(event) => setRequestPlusBetaAfterSignIn(event.target.checked)}
                />
                <Typography as="small" size="caption" tone="muted">
                  {t('settings.access.plusBetaRequestCheckboxHint')}
                </Typography>
              </Stack>
              <Button
                fullWidth
                loading={pendingAction === 'request-code'}
                loadingLabel={t('settings.access.sendingCode')}
                type="submit"
              >
                {t('settings.access.sendCode')}
              </Button>
            </Stack>
          </form>
        )}
      </Stack>
    </Card>
  )
}
