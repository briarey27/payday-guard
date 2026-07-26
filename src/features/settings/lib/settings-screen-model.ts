import type { Settings } from '@/domain/types'

export function toSettingsDraft(settings: Settings) {
  return {
    calculationMode: settings.calculationMode,
    forecastHorizonDays: String(settings.forecastHorizonDays),
    includeTodayAsSpendDay: settings.includeTodayAsSpendDay,
    locale: settings.locale,
    lowDailyThreshold: String(settings.lowDailyThreshold),
    missedCheckInGraceDays: String(settings.missedCheckInGraceDays),
    missedCheckInPolicy: settings.missedCheckInPolicy,
    reserveBuffer: String(settings.reserveBuffer),
    roundingMode: settings.roundingMode,
    theme: settings.theme,
  }
}

export type SettingsDraft = ReturnType<typeof toSettingsDraft>

export function readNumber(value: string) {
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : 0
}

export function readTextFile(file: File) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader()

    reader.addEventListener('load', () => {
      resolve(typeof reader.result === 'string' ? reader.result : '')
    })
    reader.addEventListener('error', () => {
      reject(reader.error ?? new Error('Unable to read backup file.'))
    })
    reader.readAsText(file)
  })
}
