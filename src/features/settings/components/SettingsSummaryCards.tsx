import type { SettingsScreenController } from '@/features/settings/hooks/useSettingsScreenController'
import { formatAmount } from '@/shared/lib/format'

import styles from '../SettingsScreen.module.css'

interface SettingsSummaryCardsProps {
  i18n: SettingsScreenController['i18n']
  records: SettingsScreenController['records']
}

export function SettingsSummaryCards({ i18n, records }: SettingsSummaryCardsProps) {
  const { intlLocale, t } = i18n

  return (
    <article className={styles.cardGrid}>
      <div className="card">
        <p className="eyebrow">{t('settings.records')}</p>
        <h3>{t('settings.recordsCount', { count: records.checkpointsCount })}</h3>
        <p>{t('settings.recordsSummary', {
          checkIns: records.dailyCheckInsCount,
          corrections: records.balanceCorrectionsCount,
        })}</p>
      </div>
      <div className="card">
        <p className="eyebrow">{t('settings.optionalExpenses')}</p>
        <h3>{records.optionalExpensesCount}</h3>
        <p>{formatAmount(records.optionalExpensesTotal, intlLocale)}</p>
      </div>
    </article>
  )
}
