import type { TodayScreenController } from '@/features/today/hooks/useTodayScreenController'
import { Button } from '@/shared/ui/Button'
import { TextInput } from '@/shared/ui/TextInput'
import { Eyebrow } from '@/shared/ui/Typography'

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
      <Eyebrow>{t('today.correction.eyebrow')}</Eyebrow>
      <h3>{t('today.correction.title')}</h3>
      <TextInput placeholder={t('today.correction.placeholder')} value={correctionForm.amount} inputMode="decimal" onChange={(event) => correctionForm.setAmount(event.target.value)} />
      <Button disabled={isSaving} type="submit">{t('today.correction.update')}</Button>
    </form>
  )
}
