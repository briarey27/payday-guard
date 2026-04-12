import { SUPPORTED_LOCALES } from '@/shared/i18n/locales'
import type { TranslateFn } from '@/shared/i18n/messages'

export function getIncomeStatusOptions(t: TranslateFn) {
  return [
    { value: 'planned', label: t('enum.incomeStatus.planned') },
    { value: 'received', label: t('enum.incomeStatus.received') },
  ] as const
}

export function getIncomeRecurrenceOptions(t: TranslateFn) {
  return [
    { value: 'none', label: t('enum.recurrence.none') },
    { value: 'monthly', label: t('enum.recurrence.monthly') },
    { value: 'semi-monthly', label: t('enum.recurrence.semi-monthly') },
    { value: 'custom', label: t('enum.recurrence.custom') },
  ] as const
}

export function getObligationTypeOptions(t: TranslateFn) {
  return [
    { value: 'rent', label: t('enum.obligationType.rent') },
    { value: 'credit_card', label: t('enum.obligationType.credit_card') },
    { value: 'loan', label: t('enum.obligationType.loan') },
    { value: 'friend_debt', label: t('enum.obligationType.friend_debt') },
    { value: 'utilities', label: t('enum.obligationType.utilities') },
    { value: 'other', label: t('enum.obligationType.other') },
  ] as const
}

export function getObligationPriorityOptions(t: TranslateFn) {
  return [
    { value: 'critical', label: t('enum.obligationPriority.critical') },
    { value: 'high', label: t('enum.obligationPriority.high') },
    { value: 'normal', label: t('enum.obligationPriority.normal') },
  ] as const
}

export function getObligationRecurrenceOptions(t: TranslateFn) {
  return [
    { value: 'none', label: t('enum.recurrence.none') },
    { value: 'monthly', label: t('enum.recurrence.monthly') },
    { value: 'custom', label: t('enum.recurrence.custom') },
  ] as const
}

export function getRoundingModeOptions(t: TranslateFn) {
  return [
    { value: 'floor', label: t('enum.roundingMode.floor') },
    { value: 'nearest', label: t('enum.roundingMode.nearest') },
  ] as const
}

export function getCategoryKindOptions(t: TranslateFn) {
  return [
    { value: 'essential', label: t('enum.categoryKind.essential') },
    { value: 'optional', label: t('enum.categoryKind.optional') },
    { value: 'harmful', label: t('enum.categoryKind.harmful') },
    { value: 'other', label: t('enum.categoryKind.other') },
  ] as const
}

export function getLanguageOptions(t: TranslateFn) {
  return SUPPORTED_LOCALES.map((locale) => ({
    value: locale,
    label: t(`language.${locale}`),
  })) as Array<{ value: (typeof SUPPORTED_LOCALES)[number]; label: string }>
}
