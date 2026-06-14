import type { SettingsScreenController } from '@/features/settings/hooks/useSettingsScreenController'

interface SettingsFeedbackProps {
  actionErrorMessage: SettingsScreenController['actionErrorMessage']
  i18n: SettingsScreenController['i18n']
  notice: SettingsScreenController['notice']
}

export function SettingsFeedback({ actionErrorMessage, i18n, notice }: SettingsFeedbackProps) {
  const { localizeMessage } = i18n

  return (
    <>
      {notice ? <p className="notice notice--safe">{notice}</p> : null}
      {actionErrorMessage ? <p className="notice notice--danger">{localizeMessage(actionErrorMessage)}</p> : null}
    </>
  )
}
