import type { CheckpointEffect, CheckpointPriority, Recurrence } from '@/domain/types'
import type { TodayScreenController } from '@/features/today/hooks/useTodayScreenController'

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
      <p className="eyebrow">{t('today.checkpoint.eyebrow')}</p>
      <h3>{t('today.checkpoint.title')}</h3>
      <label>
        {t('today.checkpoint.titleField')}
        <input value={checkpointForm.title} onChange={(event) => checkpointForm.setTitle(event.target.value)} />
      </label>
      <label>
        {t('today.checkpoint.amount')}
        <input value={checkpointForm.amount} inputMode="decimal" onChange={(event) => checkpointForm.setAmount(event.target.value)} />
      </label>
      <label>
        {t('today.checkpoint.type')}
        <select value={checkpointForm.effect} onChange={(event) => checkpointForm.setEffect(event.target.value as CheckpointEffect)}>
          <option value="outflow">{t('enum.effect.outflow')}</option>
          <option value="inflow">{t('enum.effect.inflow')}</option>
          <option value="target_reserve">{t('enum.effect.target_reserve')}</option>
        </select>
      </label>
      <label>
        {t('today.checkpoint.recurrence')}
        <select
          disabled={checkpointForm.effect === 'target_reserve'}
          value={checkpointForm.effect === 'target_reserve' ? 'none' : checkpointForm.recurrence}
          onChange={(event) => checkpointForm.setRecurrence(event.target.value as Recurrence)}
        >
          <option value="none">{t('enum.recurrence.none')}</option>
          <option value="monthly">{t('enum.recurrence.monthly')}</option>
        </select>
      </label>
      {checkpointForm.recurrence === 'monthly' && checkpointForm.effect !== 'target_reserve' ? (
        <label>
          {t('today.checkpoint.dayOfMonth')}
          <input
            max={31}
            min={1}
            type="number"
            value={checkpointForm.dayOfMonth}
            onChange={(event) => checkpointForm.setDayOfMonth(event.target.value)}
          />
        </label>
      ) : (
        <label>
          {t('today.checkpoint.date')}
          <input type="date" value={checkpointForm.date} onChange={(event) => checkpointForm.setDate(event.target.value)} />
        </label>
      )}
      <label>
        {t('today.checkpoint.priority')}
        <select value={checkpointForm.priority} onChange={(event) => checkpointForm.setPriority(event.target.value as CheckpointPriority)}>
          <option value="critical">{t('enum.priority.critical')}</option>
          <option value="high">{t('enum.priority.high')}</option>
          <option value="normal">{t('enum.priority.normal')}</option>
        </select>
      </label>
      <button className="action-button" disabled={isSaving} type="submit">{t('today.checkpoint.save')}</button>
    </form>
  )
}
