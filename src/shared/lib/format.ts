import { getDocumentLocale } from '@/shared/i18n/locales'

export function formatCurrency(amount: number, currency: string, locale = getDocumentLocale()) {
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency,
    maximumFractionDigits: 0,
  }).format(amount)
}

export function formatAmount(amount: number, locale = getDocumentLocale()) {
  return new Intl.NumberFormat(locale, {
    maximumFractionDigits: 2,
    minimumFractionDigits: Number.isInteger(amount) ? 0 : 2,
  }).format(amount)
}

export function formatPercent(value: number, locale = getDocumentLocale()) {
  return `${new Intl.NumberFormat(locale, { maximumFractionDigits: 0 }).format(Math.round(value))}%`
}
