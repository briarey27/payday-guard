import {
  accessStoreSelectors,
  setDevAccessTier,
  useAccessStore,
} from '@/app/access/access-store'
import { useI18n } from '@/shared/i18n/useI18n'
import { Radio, RadioGroup } from '@/shared/ui/RadioGroup'
import { Stack } from '@/shared/ui/Stack'
import { Card } from '@/shared/ui/Surface'
import { Eyebrow, Typography } from '@/shared/ui/Typography'

export function SettingsDevAccessPanel() {
  const { t } = useI18n()
  const effectiveTier = useAccessStore(accessStoreSelectors.effectiveTier)

  return (
    <Card padding="md" tone="accent">
      <Stack gap="md">
        <Stack gap="xs">
          <Eyebrow>{t('settings.devAccess.eyebrow')}</Eyebrow>
          <Typography as="h2" size="title" weight="semibold">
            {t('settings.devAccess.title')}
          </Typography>
          <Typography tone="muted">{t('settings.devAccess.description')}</Typography>
        </Stack>

        <RadioGroup legend={t('settings.devAccess.planLabel')}>
          {(['free', 'full'] as const).map((tier) => (
            <Radio
              checked={effectiveTier === tier}
              key={tier}
              label={t(`settings.access.tier${tier === 'free' ? 'Free' : 'Full'}`)}
              name="dev-access-tier"
              value={tier}
              onChange={() => setDevAccessTier(tier)}
            />
          ))}
        </RadioGroup>
      </Stack>
    </Card>
  )
}
