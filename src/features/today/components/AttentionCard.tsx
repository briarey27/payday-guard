import type { TodayScreenController } from '@/features/today/hooks/useTodayScreenController'
import { Notice } from '@/shared/ui/Notice'
import { Stack } from '@/shared/ui/Stack'
import { Typography } from '@/shared/ui/Typography'

type Snapshot = NonNullable<TodayScreenController['snapshot']>

interface AttentionCardProps {
  i18n: TodayScreenController['i18n']
  snapshot: Snapshot
}

export function AttentionCard({ i18n, snapshot }: AttentionCardProps) {
  const { localizeMessage, t } = i18n
  const reasons = [...snapshot.dangerReasons, ...snapshot.warningReasons]

  if (reasons.length === 0) {
    return null
  }

  return (
    <Notice tone={snapshot.dangerReasons.length > 0 ? 'danger' : 'warning'}>
      <Stack gap="xs">
        <Typography as="strong" caps size="caption" weight="semibold">{t('today.attention.eyebrow')}</Typography>
        {reasons.map((reason) => (
          <Typography key={reason}>{localizeMessage(reason)}</Typography>
        ))}
      </Stack>
    </Notice>
  )
}
