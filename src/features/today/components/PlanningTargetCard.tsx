import type { TodayScreenController } from '@/features/today/hooks/useTodayScreenController'
import { formatDateForDisplay } from '@/shared/lib/date'
import { formatAmount } from '@/shared/lib/format'
import { Eyebrow } from '@/shared/ui/Typography'

type Snapshot = NonNullable<TodayScreenController['snapshot']>

interface PlanningTargetCardProps {
  boundaryCheckpoint: TodayScreenController['boundaryCheckpoint']
  i18n: TodayScreenController['i18n']
  snapshot: Snapshot
}

export function PlanningTargetCard({ boundaryCheckpoint, i18n, snapshot }: PlanningTargetCardProps) {
  const { intlLocale, t } = i18n

  return (
    <article className="card">
      <Eyebrow>{t('today.planningTarget.eyebrow')}</Eyebrow>
      <h3>{boundaryCheckpoint?.title ?? (snapshot.planningWindow.nextInflowDate ? t('today.planningTarget.nextIncome') : t('today.planningTarget.fallback'))}</h3>
      <p>{t('today.planningTarget.windowEnds', { date: formatDateForDisplay(snapshot.planningWindow.endDate, intlLocale) })}</p>
      {snapshot.activeTargetReserve ? (
        <p>{t('today.planningTarget.protectedReserve', { amount: formatAmount(snapshot.activeTargetReserve.amount, intlLocale) })}</p>
      ) : null}
    </article>
  )
}
