import type { TodayScreenController } from '@/features/today/hooks/useTodayScreenController'

import styles from '../TodayScreen.module.css'

interface BalanceCorrectionFormProps {
  correctionForm: TodayScreenController['correctionForm']
  i18n: TodayScreenController['i18n']
  isSaving: boolean
}

export function BalanceCorrectionForm({ correctionForm, i18n, isSaving }: BalanceCorrectionFormProps) {
  const { t } = i18n

  return (
    <form className={`card ${styles.formGrid}`} onSubmit={correctionForm.submit}>
      <p className="eyebrow">{t('today.correction.eyebrow')}</p>
      <h3>{t('today.correction.title')}</h3>
      <input placeholder={t('today.correction.placeholder')} value={correctionForm.amount} inputMode="decimal" onChange={(event) => correctionForm.setAmount(event.target.value)} />
      <button className="action-button" disabled={isSaving} type="submit">{t('today.correction.update')}</button>
    </form>
  )
}
