import { Link } from 'react-router-dom'

import { TodayAffordabilityCard } from '@/features/today/components/TodayAffordabilityCard'
import { TodayHeroCard } from '@/features/today/components/TodayHeroCard'
import { TodayQuickActionsCard } from '@/features/today/components/TodayQuickActionsCard'
import { TodayUtilityDock } from '@/features/today/components/TodayUtilityDock'
import { useTodayScreenController } from '@/features/today/hooks/useTodayScreenController'
import { useI18n } from '@/shared/i18n/useI18n'
import { StatusCard } from '@/shared/ui/StatusCard'

function ProfileIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24">
      <path
        d="M12 3.75a4 4 0 1 1 0 8 4 4 0 0 1 0-8Zm0 10c4.28 0 7.75 2.95 7.75 6.587a.75.75 0 0 1-.75.75h-14.5a.75.75 0 0 1-.75-.75c0-3.636 3.47-6.587 7.75-6.587Zm0 1.5c-3.16 0-5.664 1.9-6.146 4.337h12.292C17.664 17.15 15.16 15.25 12 15.25Z"
        fill="currentColor"
      />
    </svg>
  )
}

export function TodayScreen() {
  const controller = useTodayScreenController()
  const { t } = useI18n()

  if (controller.status === 'error') {
    return (
      <section className="screen screen--today">
        <StatusCard message={controller.errorMessage ?? t('status.loadError')} />
      </section>
    )
  }

  if (controller.status === 'loading' || controller.settings === null || controller.snapshot === null) {
    return (
      <section className="screen screen--today">
        <StatusCard message={t('status.loadingBudget')} />
      </section>
    )
  }

  return (
    <section className="screen screen--today">
      <div className="today-topbar">
        <Link aria-label={t('today.utility.settings')} className="today-profile-link" to="/settings">
          <ProfileIcon />
        </Link>
      </div>
      <TodayHeroCard snapshot={controller.snapshot} />
      <TodayQuickActionsCard viewModel={controller.quickActions} />
      {controller.affordabilityResult && controller.quickActions.activePanel !== 'affordability' ? (
        <TodayAffordabilityCard affordabilityResult={controller.affordabilityResult} />
      ) : null}
      <TodayUtilityDock overview={controller.overview} />
    </section>
  )
}
