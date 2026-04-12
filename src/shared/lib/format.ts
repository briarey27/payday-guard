import { getDocumentLocale } from '@/shared/i18n/locales'

export function formatCurrency(amount: number, currency: string, locale = getDocumentLocale()) {
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency,
    maximumFractionDigits: 0,
  }).format(amount)
}

export function formatPercent(value: number, locale = getDocumentLocale()) {
  return `${new Intl.NumberFormat(locale, { maximumFractionDigits: 0 }).format(Math.round(value))}%`
}
