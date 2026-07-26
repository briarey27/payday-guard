import type { ISODateString } from '@/domain/types'
import { getDocumentLocale } from '@/shared/i18n/locales'

function pad(value: number) {
  return String(value).padStart(2, '0')
}

export function toDateKey(date: ISODateString) {
  return date.slice(0, 10)
}

export function parseDateKey(date: ISODateString) {
  const [year, month, day] = toDateKey(date).split('-').map(Number)
  return new Date(Date.UTC(year, month - 1, day))
}

export function formatDateKey(date: Date) {
  return `${date.getUTCFullYear()}-${pad(date.getUTCMonth() + 1)}-${pad(date.getUTCDate())}`
}

export function formatDateForDisplay(date: ISODateString, locale = getDocumentLocale()) {
  return new Intl.DateTimeFormat(locale, {
    dateStyle: 'medium',
    timeZone: 'UTC',
  }).format(parseDateKey(date))
}

export function formatDateWithoutYear(date: ISODateString, locale = getDocumentLocale()) {
  return new Intl.DateTimeFormat(locale, {
    day: 'numeric',
    month: 'short',
    timeZone: 'UTC',
  }).format(parseDateKey(date))
}

export function todayKey(date = new Date()) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

export function addDays(date: ISODateString, days: number) {
  const next = parseDateKey(date)
  next.setUTCDate(next.getUTCDate() + days)
  return formatDateKey(next)
}

export function addMonths(date: ISODateString, months: number) {
  const parsed = parseDateKey(date)
  const year = parsed.getUTCFullYear()
  const month = parsed.getUTCMonth()
  const day = parsed.getUTCDate()
  const targetMonth = month + months
  const targetYear = year + Math.floor(targetMonth / 12)
  const normalizedMonth = ((targetMonth % 12) + 12) % 12
  const safeDay = Math.min(day, getDaysInMonth(targetYear, normalizedMonth + 1))

  return formatDateKey(new Date(Date.UTC(targetYear, normalizedMonth, safeDay)))
}

export function startOfMonth(date: ISODateString) {
  const parsed = parseDateKey(date)
  return formatDateKey(new Date(Date.UTC(parsed.getUTCFullYear(), parsed.getUTCMonth(), 1)))
}

export function getDaysInMonth(year: number, month: number) {
  return new Date(Date.UTC(year, month, 0)).getUTCDate()
}

export function clampDayOfMonth(year: number, month: number, dayOfMonth: number) {
  return Math.max(1, Math.min(dayOfMonth, getDaysInMonth(year, month)))
}

export function resolveMonthlyDate(year: number, month: number, dayOfMonth: number) {
  return formatDateKey(
    new Date(Date.UTC(year, month - 1, clampDayOfMonth(year, month, dayOfMonth))),
  )
}

export function diffInCalendarDays(later: ISODateString, earlier: ISODateString) {
  const millisecondsPerDay = 24 * 60 * 60 * 1000
  return Math.round((parseDateKey(later).getTime() - parseDateKey(earlier).getTime()) / millisecondsPerDay)
}

export function compareDateKeys(left: ISODateString, right: ISODateString) {
  return toDateKey(left).localeCompare(toDateKey(right))
}

export function isDateOnOrBefore(left: ISODateString, right: ISODateString) {
  return compareDateKeys(left, right) <= 0
}

export function isDateOnOrAfter(left: ISODateString, right: ISODateString) {
  return compareDateKeys(left, right) >= 0
}

export function listDateRange(start: ISODateString, end: ISODateString) {
  const dates: string[] = []
  let cursor = toDateKey(start)
  const endKey = toDateKey(end)

  while (compareDateKeys(cursor, endKey) <= 0) {
    dates.push(cursor)
    cursor = addDays(cursor, 1)
  }

  return dates
}
