import type { PropsWithChildren } from 'react'
import { useEffect, useMemo } from 'react'

import type { AppLocale } from '@/domain/types'
import { I18nContext, type I18nContextValue } from '@/shared/i18n/context'
import { createTranslator, getSystemCategoryName, localizeAppMessage } from '@/shared/i18n/messages'
import { resolveIntlLocale } from '@/shared/i18n/locales'

export function LocaleProvider({
  children,
  locale,
}: PropsWithChildren<{ locale: AppLocale }>) {
  const intlLocale = useMemo(() => resolveIntlLocale(locale), [locale])
  const t = useMemo(() => createTranslator(locale), [locale])

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.lang = intlLocale
    }
  }, [intlLocale])

  const value = useMemo<I18nContextValue>(
    () => ({
      intlLocale,
      locale,
      localizeMessage: (message) => localizeAppMessage(message, locale, t),
      t,
      translateCategoryName: (category) => getSystemCategoryName(category, t),
    }),
    [intlLocale, locale, t],
  )

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>
}
