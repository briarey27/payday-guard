import type { AppLocale } from '@/domain/types'

export const DEFAULT_LOCALE: AppLocale = 'en'
export const SUPPORTED_LOCALES: AppLocale[] = ['en', 'ru', 'es']

const INTL_LOCALE_MAP: Record<AppLocale, string> = {
  en: 'en-US',
  es: 'es-ES',
  ru: 'ru-RU',
}

export function detectPreferredLocale(language?: string | null): AppLocale {
  const normalized = language?.toLowerCase() ?? (typeof navigator !== 'undefined' ? navigator.language.toLowerCase() : '')

  if (normalized.startsWith('ru')) {
    return 'ru'
  }

  if (normalized.startsWith('es')) {
    return 'es'
  }

  return DEFAULT_LOCALE
}

export function resolveIntlLocale(locale: AppLocale) {
  return INTL_LOCALE_MAP[locale]
}

export function getDocumentLocale() {
  if (typeof document !== 'undefined') {
    return document.documentElement.lang || resolveIntlLocale(DEFAULT_LOCALE)
  }

  return resolveIntlLocale(DEFAULT_LOCALE)
}
