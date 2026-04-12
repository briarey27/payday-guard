import { Link } from 'react-router-dom'

import type { TodayOverviewViewModel } from '@/features/today/today-screen.types'
import { useI18n } from '@/shared/i18n/useI18n'
import { formatDateForDisplay } from '@/shared/lib/date'
import { formatAmount } from '@/shared/lib/format'

interface TodayUtilityDockProps {
  overview: TodayOverviewViewModel
}

function HelpIcon() {
  return <span aria-hidden="true">?</span>
}

function PlansIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24">
      <path
        d="M6.75 6.25A2.75 2.75 0 0 1 9.5 3.5h5A2.75 2.75 0 0 1 17.25 6.25v1.127c0 .17.092.327.24.41l1.24.699a2.75 2.75 0 0 1 1.021 3.758l-2.5 4.33a2.75 2.75 0 0 1-3.758 1.021l-1.243-.718a.5.5 0 0 0-.5 0l-1.243.718a2.75 2.75 0 0 1-3.758-1.02l-2.5-4.331a2.75 2.75 0 0 1 1.021-3.758l1.24-.699a.47.47 0 0 0 .24-.41V6.25Zm2 0v.982c0 .887-.478 1.705-1.25 2.14l-1.24.7a.75.75 0 0 0-.279 1.024l2.5 4.33a.75.75 0 0 0 1.025.28l1.242-.719a2.5 2.5 0 0 1 2.5 0l1.242.718a.75.75 0 0 0 1.025-.28l2.5-4.329a.75.75 0 0 0-.279-1.024l-1.24-.7a2.47 2.47 0 0 1-1.25-2.14V6.25a.75.75 0 0 0-.75-.75h-5a.75.75 0 0 0-.75.75Z"
        fill="currentColor"
      />
    </svg>
  )
}

function CloseButton({ onClose }: { onClose: () => void }) {
  const { t } = useI18n()

  return (
    <button
      aria-label={t('common.cancel')}
      className="sheet-close"
      onClick={onClose}
      type="button"
    >
      x
    </button>
  )
}

export function TodayUtilityDock({ overview }: TodayUtilityDockProps) {
  const { t } = useI18n()

  return (
    <>
      <div className="today-utility-dock">
        <button
          aria-label={t('today.utility.help')}
          className="today-utility-button"
          onClick={overview.onOpen}
          type="button"
        >
          <HelpIcon />
        </button>
        <Link
          aria-label={t('today.utility.plans')}
          className="today-utility-button"
          to="/plans"
        >
          <PlansIcon />
        </Link>
      </div>

      {overview.isOpen ? (
        <div className="sheet-backdrop" onClick={overview.onClose} role="presentation">
          <section
            aria-label={t('today.utility.help')}
            className="bottom-sheet"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="bottom-sheet__handle" />
            <div className="bottom-sheet__header">
              <h3>{t('today.overview.title')}</h3>
              <CloseButton onClose={overview.onClose} />
            </div>

            <div className="today-overview-sheet">
              <div className="today-overview-sheet__section">
                <h4 className="today-overview-sheet__title">{t('today.overview.obligations')}</h4>
                {overview.upcomingObligations.length === 0 ? (
                  <p className="muted-copy">{t('today.overview.obligationsEmpty')}</p>
                ) : (
                  <ul className="list">
                    {overview.upcomingObligations.map((item) => (
                      <li className="list__item" key={item.id}>
                        <span>
                          <strong>{formatAmount(item.amount)}</strong>
                          <br />
                          <span className="muted-copy">
                            {t('today.overview.inDays', { count: item.daysAway })}
                          </span>
                        </span>
                        <span>
                          {item.title}
                          <br />
                          <span className="muted-copy">{formatDateForDisplay(item.date)}</span>
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="today-overview-sheet__section">
                <h4 className="today-overview-sheet__title">{t('today.overview.incomes')}</h4>
                {overview.upcomingIncomes.length === 0 ? (
                  <p className="muted-copy">{t('today.overview.incomesEmpty')}</p>
                ) : (
                  <ul className="list">
                    {overview.upcomingIncomes.map((item) => (
                      <li className="list__item" key={item.id}>
                        <span>
                          <strong>{formatAmount(item.amount)}</strong>
                          <br />
                          <span className="muted-copy">
                            {t('today.overview.inDays', { count: item.daysAway })}
                          </span>
                        </span>
                        <span>
                          {item.title}
                          <br />
                          <span className="muted-copy">{formatDateForDisplay(item.date)}</span>
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              {overview.recommendation ? (
                <article className="card card--nested card--warning">
                  <p className="muted-copy">{t('today.overview.recommendation')}</p>
                  <p>{overview.recommendation}</p>
                </article>
              ) : null}
            </div>
          </section>
        </div>
      ) : null}
    </>
  )
}
