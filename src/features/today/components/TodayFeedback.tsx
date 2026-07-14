import type { TodayScreenController } from '@/features/today/hooks/useTodayScreenController'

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
        {notice ? <p className="notice notice--safe">{notice}</p> : null}
      </div>
      <div aria-atomic="true" aria-live="assertive" role="alert">
        {actionErrorMessage ? <p className="notice notice--danger">{localizeMessage(actionErrorMessage)}</p> : null}
      </div>
    </>
  )
}
