import type { TodayScreenController } from '@/features/today/hooks/useTodayScreenController'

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
    <article className="card">
      <p className="eyebrow">{t('today.attention.eyebrow')}</p>
      {reasons.map((reason) => (
        <p key={reason}>{localizeMessage(reason)}</p>
      ))}
    </article>
  )
}
