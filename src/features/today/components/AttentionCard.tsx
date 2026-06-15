import type { TodayScreenController } from '@/features/today/hooks/useTodayScreenController'
import { Eyebrow } from '@/shared/ui/Typography'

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
      <Eyebrow>{t('today.attention.eyebrow')}</Eyebrow>
      {reasons.map((reason) => (
        <p key={reason}>{localizeMessage(reason)}</p>
      ))}
    </article>
  )
}
