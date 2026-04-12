import { createContext } from 'react'

import type { Category } from '@/domain/types'
import type { AppLocale } from '@/domain/types'
import type { TranslateFn } from '@/shared/i18n/messages'

export interface I18nContextValue {
  locale: AppLocale
  intlLocale: string
  localizeMessage: (message: string) => string
  t: TranslateFn
  translateCategoryName: (category: Pick<Category, 'id' | 'isSystem' | 'name'>) => string
}

export const I18nContext = createContext<I18nContextValue | null>(null)
