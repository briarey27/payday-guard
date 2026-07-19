import type { TodayScreenController } from '@/features/today/hooks/useTodayScreenController'
import { Notice } from '@/shared/ui/Notice'
import { Typography } from '@/shared/ui/Typography'

interface TodayFeedbackProps {
  actionErrorMessage: TodayScreenController['actionErrorMessage']
  i18n: TodayScreenController['i18n']
  notice: TodayScreenController['notice']
}

export function TodayFeedback({ actionErrorMessage, i18n, notice }: TodayFeedbackProps) {
  const { localizeMessage } = i18n

  return (
    <>
      <div aria-atomic="true" aria-live="polite" role="status">
        {notice ? (
          <Notice tone="success">
            <Typography tone="success">{notice}</Typography>
          </Notice>
        ) : null}
      </div>
      <div aria-atomic="true" aria-live="assertive" role="alert">
        {actionErrorMessage ? (
          <Notice tone="danger">
            <Typography tone="danger">{localizeMessage(actionErrorMessage)}</Typography>
          </Notice>
        ) : null}
      </div>
    </>
  )
}
