import type { SettingsScreenController } from '@/features/settings/hooks/useSettingsScreenController'
import { Notice } from '@/shared/ui/Notice'

interface SettingsFeedbackProps {
  actionErrorMessage: SettingsScreenController['actionErrorMessage']
  i18n: SettingsScreenController['i18n']
  notice: SettingsScreenController['notice']
}

export function SettingsFeedback({ actionErrorMessage, i18n, notice }: SettingsFeedbackProps) {
  const { localizeMessage } = i18n

  return (
    <>
      <div aria-atomic="true" aria-live="polite" role="status">
        {notice ? <Notice tone="success">{notice}</Notice> : null}
      </div>
      <div aria-atomic="true" aria-live="assertive" role="alert">
        {actionErrorMessage ? <Notice tone="danger">{localizeMessage(actionErrorMessage)}</Notice> : null}
      </div>
    </>
  )
}
