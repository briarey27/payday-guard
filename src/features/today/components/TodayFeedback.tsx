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
      {notice ? <p className="notice notice--safe">{notice}</p> : null}
      {actionErrorMessage ? <p className="notice notice--danger">{localizeMessage(actionErrorMessage)}</p> : null}
    </>
  )
}
