import type { CheckpointEffect, Recurrence } from '@/domain/types'
import type { TodayScreenController } from '@/features/today/hooks/useTodayScreenController'
import { Button } from '@/shared/ui/Button'
import { Select } from '@/shared/ui/Select'
import { TextInput } from '@/shared/ui/TextInput'
import { Eyebrow } from '@/shared/ui/Typography'

import styles from '../TodayScreen.module.css'

interface CheckpointFormProps {
  checkpointForm: TodayScreenController['checkpointForm']
  i18n: TodayScreenController['i18n']
  isSaving: boolean
}

export function CheckpointForm({ checkpointForm, i18n, isSaving }: CheckpointFormProps) {
  const { t } = i18n

  return (
    <form className={`card ${styles.formGrid}`} onSubmit={checkpointForm.submit}>
      <Eyebrow>{t('today.checkpoint.eyebrow')}</Eyebrow>
      <h3>{t('today.checkpoint.title')}</h3>
      <TextInput label={t('today.checkpoint.titleField')} value={checkpointForm.title} onChange={(event) => checkpointForm.setTitle(event.target.value)} />
      <TextInput label={t('today.checkpoint.amount')} value={checkpointForm.amount} inputMode="decimal" onChange={(event) => checkpointForm.setAmount(event.target.value)} />
      <Select
        label={t('today.checkpoint.type')}
        value={checkpointForm.effect}
        onChange={(event) => checkpointForm.setEffect(event.target.value as CheckpointEffect)}
        options={[
          { label: t('enum.effect.outflow'), value: 'outflow' },
          { label: t('enum.effect.inflow'), value: 'inflow' },
          { label: t('enum.effect.target_reserve'), value: 'target_reserve' },
        ]}
      />
      <Select
        disabled={checkpointForm.effect === 'target_reserve'}
        label={t('today.checkpoint.recurrence')}
        value={checkpointForm.effect === 'target_reserve' ? 'none' : checkpointForm.recurrence}
        onChange={(event) => checkpointForm.setRecurrence(event.target.value as Recurrence)}
        options={[
          { label: t('enum.recurrence.none'), value: 'none' },
          { label: t('enum.recurrence.monthly'), value: 'monthly' },
        ]}
      />
      {checkpointForm.recurrence === 'monthly' && checkpointForm.effect !== 'target_reserve' ? (
        <TextInput
          label={t('today.checkpoint.dayOfMonth')}
          max={31}
          min={1}
          type="number"
          value={checkpointForm.dayOfMonth}
          onChange={(event) => checkpointForm.setDayOfMonth(event.target.value)}
        />
      ) : (
        <TextInput label={t('today.checkpoint.date')} type="date" value={checkpointForm.date} onChange={(event) => checkpointForm.setDate(event.target.value)} />
      )}
      <Button disabled={isSaving} type="submit">{t('today.checkpoint.save')}</Button>
    </form>
  )
}
