import type { TodayScreenController } from '@/features/today/hooks/useTodayScreenController'
import { TransientNotice } from '@/shared/ui/TransientNotice'

interface TodayFeedbackProps {
  dismissNotice: TodayScreenController['dismissNotice']
  notice: TodayScreenController['notice']
}

export function TodayFeedback({ dismissNotice, notice }: TodayFeedbackProps) {
  return (
    <TransientNotice
      message={notice?.message ?? null}
      role={notice?.role}
      onDismiss={dismissNotice}
    />
  )
}
