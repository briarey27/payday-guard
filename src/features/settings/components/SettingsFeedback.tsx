import type { SettingsScreenController } from '@/features/settings/hooks/useSettingsScreenController'
import { TransientNotice } from '@/shared/ui/TransientNotice'

interface SettingsFeedbackProps {
  dismissNotice: SettingsScreenController['dismissNotice']
  notice: SettingsScreenController['notice']
}

export function SettingsFeedback({ dismissNotice, notice }: SettingsFeedbackProps) {
  return <TransientNotice message={notice} onDismiss={dismissNotice} />
}
