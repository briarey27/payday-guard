import type { TodayScreenController } from '@/features/today/hooks/useTodayScreenController'
import { formatAmount } from '@/shared/lib/format'
import { Notice } from '@/shared/ui/Notice'
import { Stack } from '@/shared/ui/Stack'
import { Typography } from '@/shared/ui/Typography'

import styles from '../TodayScreen.module.css'

type Snapshot = NonNullable<TodayScreenController['snapshot']>

interface MonthlyShortfallAlertProps {
  i18n: TodayScreenController['i18n']
  summary: Snapshot['recurringMonthly']
}

export function MonthlyShortfallAlert({ i18n, summary }: MonthlyShortfallAlertProps) {
  const { intlLocale, t } = i18n

  if (summary.shortfall <= 0) {
    return null
  }

  return (
    <Notice tone="danger">
      <Stack gap="sm">
        <Typography as="strong" caps size="caption" weight="semibold">{t('today.monthlyShortfall.eyebrow')}</Typography>
        <Typography as="h3" size="label" weight="bold">{t('today.monthlyShortfall.title', {
          amount: formatAmount(summary.shortfall, intlLocale),
        })}</Typography>
        <Typography>{t('today.monthlyShortfall.body')}</Typography>
        <dl className={styles.monthlyShortfallNumbers}>
          <div>
            <Typography as="dt" size="caption" tone="muted">{t('today.monthlyShortfall.income')}</Typography>
            <Typography as="dd" numeric size="label" weight="semibold">{formatAmount(summary.incomeTotal, intlLocale)}</Typography>
          </div>
          <div>
            <Typography as="dt" size="caption" tone="muted">{t('today.monthlyShortfall.payments')}</Typography>
            <Typography as="dd" numeric size="label" weight="semibold">{formatAmount(summary.outflowTotal + summary.targetReserveTotal, intlLocale)}</Typography>
          </div>
        </dl>
      </Stack>
    </Notice>
  )
}
