import type { SettingsScreenController } from '@/features/settings/hooks/useSettingsScreenController'
import { formatAmount } from '@/shared/lib/format'
import { Card } from '@/shared/ui/Surface'
import { Eyebrow, Typography } from '@/shared/ui/Typography'

import styles from '../SettingsScreen.module.css'

interface SettingsSummaryCardsProps {
  i18n: SettingsScreenController['i18n']
  records: SettingsScreenController['records']
}

export function SettingsSummaryCards({ i18n, records }: SettingsSummaryCardsProps) {
  const { intlLocale, t } = i18n

  return (
    <article className={styles.cardGrid}>
      <Card>
        <Eyebrow>{t('settings.records')}</Eyebrow>
        <Typography as="h3" size="title" weight="bold">{t('settings.recordsCount', { count: records.checkpointsCount })}</Typography>
        <Typography>{t('settings.recordsSummary', {
          checkIns: records.dailyCheckInsCount,
          corrections: records.balanceCorrectionsCount,
        })}</Typography>
      </Card>
      <Card>
        <Eyebrow>{t('settings.optionalExpenses')}</Eyebrow>
        <Typography as="h3" numeric size="title" weight="bold">{records.optionalExpensesCount}</Typography>
        <Typography numeric>{formatAmount(records.optionalExpensesTotal, intlLocale)}</Typography>
      </Card>
    </article>
  )
}
