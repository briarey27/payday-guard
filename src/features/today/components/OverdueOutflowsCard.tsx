import type { TodayScreenController } from '@/features/today/hooks/useTodayScreenController'
import { addDays, formatDateForDisplay } from '@/shared/lib/date'
import { formatAmount } from '@/shared/lib/format'
import { Button } from '@/shared/ui/Button'
import { Card, Surface } from '@/shared/ui/Surface'
import { TextInput } from '@/shared/ui/TextInput'
import { Typography } from '@/shared/ui/Typography'

import styles from '../TodayScreen.module.css'

type Snapshot = NonNullable<TodayScreenController['snapshot']>

interface OverdueOutflowsCardProps {
  i18n: TodayScreenController['i18n']
  reschedule: TodayScreenController['reschedule']
  snapshot: Snapshot
  today: TodayScreenController['today']
}

export function OverdueOutflowsCard({ i18n, reschedule, snapshot, today }: OverdueOutflowsCardProps) {
  const { intlLocale, t } = i18n

  if (snapshot.overduePlannedOutflows.length === 0) {
    return null
  }

  return (
    <Card>
      <Typography caps size="caption" tone="muted" weight="semibold">{t('today.overdue.eyebrow')}</Typography>
      <Typography as="h3" size="label" weight="bold">{t('today.overdue.title')}</Typography>
      <ul className={styles.plainList}>
        {snapshot.overduePlannedOutflows.map((occurrence) => (
          <li key={occurrence.id}>
            <Surface className={styles.overdueItem} padding="sm" radius="sm" tone="soft">
              <Typography as="strong" weight="semibold">{occurrence.title}</Typography>
              <Typography as="span" size="caption" tone="muted">{t('today.overdue.amountLine', {
                amount: formatAmount(occurrence.amount, intlLocale),
                date: formatDateForDisplay(occurrence.date, intlLocale),
              })}</Typography>
              <div className={styles.actionRow}>
                <Button size="sm" variant="ghost" onClick={() => void reschedule.resolveCheckpoint(occurrence.source, 'completed')}>
                  <Typography as="span" size="caption" weight="semibold">{t('common.completed')}</Typography>
                </Button>
                <Button size="sm" variant="ghost" onClick={() => void reschedule.resolveCheckpoint(occurrence.source, 'skipped')}>
                  <Typography as="span" size="caption" weight="semibold">{t('common.skipped')}</Typography>
                </Button>
                <Button size="sm" variant="ghost" onClick={() => void reschedule.resolveCheckpoint(occurrence.source, 'archived')}>
                  <Typography as="span" size="caption" weight="semibold">{t('common.archived')}</Typography>
                </Button>
              </div>
              <div className={styles.inlineControls}>
                <TextInput
                  aria-label={`New date for ${occurrence.title}`}
                  type="date"
                  value={reschedule.dates[occurrence.checkpointId] ?? addDays(today, 1)}
                  onChange={(event) => reschedule.setDate(occurrence.checkpointId, event.target.value)}
                />
                <Button size="sm" variant="ghost" onClick={() => void reschedule.rescheduleCheckpoint(occurrence.source)}>
                  <Typography as="span" size="caption" weight="semibold">{t('common.reschedule')}</Typography>
                </Button>
              </div>
            </Surface>
          </li>
        ))}
      </ul>
    </Card>
  )
}
