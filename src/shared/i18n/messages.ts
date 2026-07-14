import type { AppLocale, Category } from '@/domain/types'
import { resolveIntlLocale } from '@/shared/i18n/locales'
import { formatDateForDisplay } from '@/shared/lib/date'

export type TranslateFn = (key: string, variables?: Record<string, string | number>) => string

const messages: Record<AppLocale, Record<string, string>> = {
  en: {
    'app.loadingScreen': 'Loading screen...',
    'app.name': 'Payday Guard',
    'app.tagline': 'Daily guardrail',
    'nav.forecast': 'Forecast',
    'nav.history': 'History',
    'nav.primary': 'Primary',
    'nav.screenPosition': 'Primary screen position',
    'nav.screenPositionValue': 'Screen {current} of {total}',
    'nav.settings': 'Settings',
    'nav.today': 'Dashboard',
    'nav.utilities': 'App tools',
    'common.archived': 'Archived',
    'common.cancel': 'Cancel',
    'common.checking': 'Checking...',
    'common.completed': 'Completed',
    'common.delete': 'Delete',
    'common.loadingForecast': 'Loading forecast...',
    'common.loadingLocalData': 'Loading local data...',
    'common.noDate': 'No date',
    'common.none': 'None',
    'common.reschedule': 'Reschedule',
    'common.saving': 'Saving...',
    'common.skipped': 'Skipped',
    'common.update': 'Update',
    'category.system.fun': 'Fun',
    'category.system.groceries': 'Groceries',
    'category.system.household': 'Household',
    'category.system.impulse': 'Impulse',
    'category.system.other': 'Other',
    'category.system.takeout': 'Takeout',
    'category.system.transport': 'Transport',
    'enum.balanceConfidence.acceptable': 'acceptable',
    'enum.balanceConfidence.fresh': 'fresh',
    'enum.balanceConfidence.stale': 'stale',
    'enum.balanceConfidence.unknown': 'unknown',
    'enum.checkInStatus.over_limit': 'overspent',
    'enum.checkInStatus.under_limit': 'spent less',
    'enum.checkInStatus.within_limit': 'within limit',
    'enum.effect.inflow': 'Income',
    'enum.effect.outflow': 'Payment',
    'enum.effect.target_reserve': 'Target reserve',
    'enum.recurrence.monthly': 'Monthly',
    'enum.recurrence.none': 'One time',
    'enum.riskLevel.danger': 'danger',
    'enum.riskLevel.safe': 'safe',
    'enum.riskLevel.warning': 'warning',
    'enum.status.archived': 'archived',
    'enum.status.completed': 'completed',
    'enum.status.planned': 'planned',
    'enum.status.skipped': 'skipped',
    'form.runCheck': 'Run check',
    'default.nextPayday': 'Next payday',
    'default.rent': 'Rent',
    'default.reserveGoal': 'Reserve goal',
    'forecast.empty': 'Forecast is not ready.',
    'forecast.balanceAfterEvents': 'Balance after events',
    'forecast.baselineDay': 'Starting point for the forecast.',
    'forecast.completeNow': 'Complete now',
    'forecast.completedNow': '{title} completed now.',
    'forecast.daysBetween': '{count} days until the next event',
    'forecast.exactExpenses': 'Recorded expenses: {amount}',
    'forecast.firstRiskyDay': 'First risky day',
    'forecast.history.balanceCorrection': 'Balance correction',
    'forecast.history.cashMovement.inflow': 'One-time income',
    'forecast.history.cashMovement.outflow': 'One-time expense',
    'forecast.history.checkpointOccurrence': 'Recurring checkpoint',
    'forecast.history.checkpointOccurrenceDescription': '{resolvedDate} · {title} · due {occurrenceDate} · {status} · {amount}',
    'forecast.history.dailyCheckIn': 'Daily check-in',
    'forecast.history.estimatedSpend': 'estimated spend {amount}',
    'forecast.history.none': 'No check-ins or corrections yet.',
    'forecast.history.optionalExpense': 'Optional expense',
    'forecast.history.title': 'History',
    'forecast.history.undoItem': 'Undo this action',
    'forecast.history.undoItemLocked': 'Undo newer actions first',
    'forecast.projection': 'Daily projection',
    'forecast.windowEnd': 'Window end',
    'history.close': 'Close history',
    'language.en': 'English',
    'language.label': 'Language',
    'language.ru': 'Русский',
    'message.addMandatoryPayment': 'Add one mandatory payment to protect.',
    'message.addNextIncome': 'Add the next income amount and date.',
    'message.addTitleAmount': 'Add a title and amount above 0.',
    'message.backupExported': 'Backup exported.',
    'message.backupImported': 'Backup imported.',
    'message.appReset': 'App reset.',
    'message.appResetFailed': 'Unable to reset local app data.',
    'message.balanceUpdated': 'Balance updated.',
    'message.cashMovementAmountRequired': 'Enter an amount greater than 0.',
    'message.cashMovementSaved': 'Balance movement saved.',
    'message.categoryDuplicate': 'A category with this name already exists.',
    'message.categoryInUse': 'This category is already used by saved expenses.',
    'message.categoryNameRequired': 'Category name is required.',
    'message.categorySystemDelete': 'System categories cannot be deleted.',
    'message.categorySystemEdit': 'System categories cannot be edited.',
    'message.checkInSaved': 'Check-in saved.',
    'message.checkpointDeleted': 'Checkpoint deleted.',
    'message.checkpointMarked': 'Checkpoint marked {status}.',
    'message.checkpointPaidNow': '{title} due {date} marked as paid now.',
    'message.checkpointOccurrenceMarked': 'Occurrence on {date} marked {status}.',
    'message.checkpointSaved': 'Checkpoint saved.',
    'message.checkpointRescheduled': 'Checkpoint rescheduled.',
    'message.chooseCheckpointDate': 'Choose a checkpoint date.',
    'message.invalidBackupJson': 'Invalid backup JSON.',
    'message.monthlyDayInvalid': 'Monthly checkpoints need a day from 1 to 31.',
    'message.purchaseAmountRequired': 'Enter a purchase amount above 0.',
    'message.purchaseSaved': 'Purchase saved as expense.',
    'message.settingsNotLoaded': 'Settings are not loaded yet.',
    'message.settingsSaved': 'Settings saved.',
    'message.setupSaved': 'Setup saved.',
    'screen.forecast.subtitle': 'Next days',
    'screen.forecast.title': 'Forecast',
    'screen.events.title': 'Events',
    'screen.settings.subtitle': 'Local model',
    'screen.settings.title': 'Settings',
    'screen.setup.subtitle': 'Start here',
    'screen.setup.title': 'First setup',
    'screen.today.subtitle': 'Safe daily limit',
    'screen.today.title': 'Dashboard',
    'settings.activeTarget': 'Active planning target',
    'settings.activeTargetSuffix': 'active target',
    'settings.backup.eyebrow': 'Backup',
    'settings.backup.file': 'Backup JSON file',
    'settings.backup.import': 'Import',
    'settings.backup.title': 'Export or import JSON',
    'settings.backup.export': 'Export',
    'settings.checkpointMeta': '{date} · {effect} · {status}',
    'settings.close': 'Close settings',
    'settings.forecastHorizonDays': 'Forecast horizon days',
    'settings.includeTodayAsSpendDay': 'Include today as spend day',
    'settings.lowDailyThreshold': 'Low daily threshold',
    'settings.missedCheckInGraceDays': 'Missed check-in grace days',
    'settings.noCheckpoints': 'No checkpoints yet.',
    'settings.nextOccurrence': 'Next occurrence: {date}',
    'settings.noOverdue': 'Nothing needs resolution.',
    'settings.optionalExpenses': 'Optional expenses',
    'settings.overdueOutflows': 'Overdue planned outflows',
    'settings.planningCheckpoints': 'Planning checkpoints',
    'settings.records': 'Records',
    'settings.recordsCount': '{count} checkpoints',
    'settings.recordsSummary': '{corrections} corrections, {checkIns} check-ins',
    'settings.reserveBuffer': 'Reserve buffer',
    'settings.reset.button': 'Reset app',
    'settings.reset.confirm': 'Reset Payday Guard? This will permanently delete all local data, settings, and history. This cannot be undone.',
    'settings.reset.description': 'Delete every local record and return Payday Guard to a fresh install state.',
    'settings.reset.eyebrow': 'Reset',
    'settings.reset.title': 'Start over',
    'settings.rules': 'Rules',
    'settings.rulesTitle': 'Daily limit settings',
    'settings.saveSettings': 'Save settings',
    'settings.targetNextIncome': 'Next income',
    'events.add': 'Add event',
    'events.addTitle': 'New event',
    'events.archived': 'Archived events',
    'events.closeEditor': 'Close event editor',
    'events.create': 'Create event',
    'events.created': 'Event created.',
    'events.deleteConfirm': 'Delete "{title}"? This also removes its saved occurrences.',
    'events.description': 'Income, payments, and savings dates that shape your daily limit.',
    'events.edit': 'Edit',
    'events.editTitle': 'Edit event',
    'events.empty': 'No planned events yet.',
    'events.restore': 'Restore',
    'events.saveChanges': 'Save changes',
    'events.title': 'Your financial rhythm',
    'events.updated': 'Event updated.',
    'status.loadError': 'Unable to load the app state.',
    'today.affordability.eyebrow': 'Can I afford it?',
    'today.affordability.newLimit': 'New daily limit: {amount}',
    'today.affordability.notAffordable': 'Not affordable',
    'today.affordability.practicalWarning': 'Practical warning: this leaves too little room.',
    'today.affordability.saveAsExpense': 'Save as expense',
    'today.affordability.shortfall': 'This creates a shortfall on {date}.',
    'today.affordability.technical': 'If you spend {amount} now, your daily limit becomes {limit} until {date}.',
    'today.affordability.technicallyAffordable': 'Technically affordable',
    'today.affordability.title': 'Test a purchase',
    'today.cashMovement.amount': 'Amount',
    'today.cashMovement.eyebrow': 'Quick balance update',
    'today.cashMovement.inflow': 'Money in',
    'today.cashMovement.note': 'Note (optional)',
    'today.cashMovement.notePlaceholder': 'What changed?',
    'today.cashMovement.now': 'Now',
    'today.cashMovement.outflow': 'Money out',
    'today.cashMovement.save': 'Save movement',
    'today.cashMovement.title': 'One-time income or expense',
    'today.attention.eyebrow': 'What needs attention',
    'today.balance.confidence': 'Confidence: {confidence}',
    'today.balance.eyebrow': 'Balance estimate',
    'today.checkIn.deltaLess': 'Roughly how much less?',
    'today.checkIn.deltaOver': 'Roughly how much over?',
    'today.checkIn.cancel': 'Cancel',
    'today.checkIn.edit': 'Edit check-in',
    'today.checkIn.editTitle': "Update today's check-in",
    'today.checkIn.eyebrow': 'Daily check-in',
    'today.checkIn.over': 'Overspent',
    'today.checkIn.save': 'Save check-in',
    'today.checkIn.saveChanges': 'Save changes',
    'today.checkIn.savedOver': 'Overspent by {amount}.',
    'today.checkIn.savedTitle': "Today's check-in is saved",
    'today.checkIn.savedUnder': 'Spent {amount} less than the limit.',
    'today.checkIn.savedWithin': 'Spent within the daily limit.',
    'today.checkIn.title': 'How did today go?',
    'today.checkIn.under': 'Spent less',
    'today.checkIn.within': 'Within limit',
    'today.checkpoint.amount': 'Amount',
    'today.checkpoint.date': 'Date',
    'today.checkpoint.dayOfMonth': 'Day of month',
    'today.checkpoint.eyebrow': 'Checkpoint',
    'today.checkpoint.monthlyOnDay': 'Monthly on day {day}',
    'today.checkpoint.recurrence': 'Recurrence',
    'today.checkpoint.save': 'Save checkpoint',
    'today.checkpoint.title': 'Add income, payment, or target',
    'today.checkpoint.titleField': 'Title',
    'today.checkpoint.type': 'Type',
    'today.correction.eyebrow': 'Balance correction',
    'today.correction.placeholder': 'Current real balance',
    'today.correction.title': 'Update real balance',
    'today.correction.update': 'Update balance',
    'today.hero.label': 'Safe to spend today',
    'today.hero.noFutureIncome': 'No future income or active target is scheduled.',
    'today.hero.spendDays': '{count} spend days',
    'today.hero.until': 'Until {date}',
    'today.monthlyShortfall.body': 'Your current balance may cover nearby dates, but the repeating plan loses money each month. Keep today’s safe limit at 0 until income, payments, or dates change.',
    'today.monthlyShortfall.eyebrow': 'Monthly gap',
    'today.monthlyShortfall.income': 'Monthly income',
    'today.monthlyShortfall.payments': 'Monthly payments',
    'today.monthlyShortfall.title': 'Recurring plan is short by {amount}/month',
    'today.overdue.amountLine': '{date} · {amount}',
    'today.overdue.eyebrow': 'Resolve overdue payment',
    'today.overdue.title': 'These amounts stay protected',
    'today.planningTarget.eyebrow': 'Planning target',
    'today.planningTarget.fallback': 'Fallback window',
    'today.planningTarget.nextIncome': 'Next income',
    'today.planningTarget.protectedReserve': 'Protected reserve: {amount}',
    'today.planningTarget.windowEnds': 'Window ends {date}.',
    'today.protected.eyebrow': 'Protected',
    'today.protected.minimumSurplus': 'Minimum surplus: {amount}',
    'today.risk.currentBalanceMissing': 'Current balance is missing.',
    'today.risk.lowDailyLimit': 'Daily safe limit is below the configured low threshold.',
    'today.risk.monthlyRecurringShortfall': 'Monthly recurring payments are higher than monthly recurring income by {amount}.',
    'today.risk.overduePayment': 'An overdue planned payment needs resolution.',
    'today.risk.projectedNegative': 'Projected balance turns negative on {date}.',
    'today.risk.protectedUnavailable': 'Protected money is not available on {date}.',
    'today.setup.currentBalance': 'Current balance',
    'today.setup.incomeAmount': 'Next monthly income amount',
    'today.setup.incomeDate': 'Next monthly income date',
    'today.setup.paymentAmount': 'Monthly payment amount',
    'today.setup.paymentDate': 'Next monthly payment date',
    'today.setup.paymentTitle': 'First protected payment',
    'today.setup.reserveAmount': 'Reserve amount',
    'today.setup.reserveDate': 'Reserve date',
    'today.setup.reserveTitle': 'Optional reserve target',
    'today.setup.save': 'Save setup',
    'today.upcoming.empty': 'No checkpoints yet.',
    'today.upcoming.eyebrow': 'Upcoming protected checkpoints',
    'today.upcoming.nextOccurrence': 'Next occurrence: {date}',
    'today.upcoming.payNow': 'Pay now',
  },
  ru: {
    'app.loadingScreen': 'Загрузка экрана...',
    'app.name': 'Payday Guard',
    'app.tagline': 'Дневной ориентир',
    'nav.forecast': 'Прогноз',
    'nav.history': 'История',
    'nav.primary': 'Основная навигация',
    'nav.screenPosition': 'Положение основного экрана',
    'nav.screenPositionValue': 'Экран {current} из {total}',
    'nav.settings': 'Настройки',
    'nav.today': 'Дашборд',
    'nav.utilities': 'Инструменты приложения',
    'common.archived': 'В архив',
    'common.cancel': 'Отмена',
    'common.checking': 'Проверка...',
    'common.completed': 'Выполнено',
    'common.delete': 'Удалить',
    'common.loadingForecast': 'Загрузка прогноза...',
    'common.loadingLocalData': 'Загружаем локальные данные...',
    'common.noDate': 'Без даты',
    'common.none': 'Нет',
    'common.reschedule': 'Перенести',
    'common.saving': 'Сохранение...',
    'common.skipped': 'Пропущено',
    'common.update': 'Обновить',
    'category.system.fun': 'Развлечения',
    'category.system.groceries': 'Продукты',
    'category.system.household': 'Быт',
    'category.system.impulse': 'Импульсивные траты',
    'category.system.other': 'Другое',
    'category.system.takeout': 'Еда вне дома',
    'category.system.transport': 'Транспорт',
    'enum.balanceConfidence.acceptable': 'приемлемая',
    'enum.balanceConfidence.fresh': 'свежая',
    'enum.balanceConfidence.stale': 'устарела',
    'enum.balanceConfidence.unknown': 'неизвестна',
    'enum.checkInStatus.over_limit': 'перерасход',
    'enum.checkInStatus.under_limit': 'потрачено меньше',
    'enum.checkInStatus.within_limit': 'в пределах лимита',
    'enum.effect.inflow': 'Доход',
    'enum.effect.outflow': 'Платёж',
    'enum.effect.target_reserve': 'Целевой резерв',
    'enum.recurrence.monthly': 'Ежемесячно',
    'enum.recurrence.none': 'Разово',
    'enum.riskLevel.danger': 'риск',
    'enum.riskLevel.safe': 'норма',
    'enum.riskLevel.warning': 'внимание',
    'enum.status.archived': 'архив',
    'enum.status.completed': 'выполнено',
    'enum.status.planned': 'запланировано',
    'enum.status.skipped': 'пропущено',
    'form.runCheck': 'Проверить',
    'default.nextPayday': 'Следующая зарплата',
    'default.rent': 'Аренда',
    'default.reserveGoal': 'Цель резерва',
    'forecast.empty': 'Прогноз пока не готов.',
    'forecast.balanceAfterEvents': 'Остаток после событий',
    'forecast.baselineDay': 'Точка отсчёта прогноза.',
    'forecast.completeNow': 'Выполнить сейчас',
    'forecast.completedNow': 'Событие «{title}» выполнено сейчас.',
    'forecast.daysBetween': 'Дней до следующего события: {count}',
    'forecast.exactExpenses': 'Учтённые расходы: {amount}',
    'forecast.firstRiskyDay': 'Первый рискованный день',
    'forecast.history.balanceCorrection': 'Коррекция баланса',
    'forecast.history.cashMovement.inflow': 'Разовый приход',
    'forecast.history.cashMovement.outflow': 'Разовый расход',
    'forecast.history.checkpointOccurrence': 'Периодический чекпоинт',
    'forecast.history.checkpointOccurrenceDescription': '{resolvedDate} · {title} · дата обязательства {occurrenceDate} · {status} · {amount}',
    'forecast.history.dailyCheckIn': 'Дневной чек-ин',
    'forecast.history.estimatedSpend': 'оценка трат {amount}',
    'forecast.history.none': 'Чек-инов и коррекций пока нет.',
    'forecast.history.optionalExpense': 'Необязательная трата',
    'forecast.history.title': 'История',
    'forecast.history.undoItem': 'Отменить это действие',
    'forecast.history.undoItemLocked': 'Сначала отмените более новые действия',
    'forecast.projection': 'Дневной прогноз',
    'forecast.windowEnd': 'Конец окна',
    'history.close': 'Закрыть историю',
    'language.en': 'English',
    'language.label': 'Язык',
    'language.ru': 'Русский',
    'message.addMandatoryPayment': 'Добавьте один обязательный платёж, который нужно защитить.',
    'message.addNextIncome': 'Укажите сумму и дату следующего дохода.',
    'message.addTitleAmount': 'Добавьте название и сумму больше 0.',
    'message.backupExported': 'Резервная копия экспортирована.',
    'message.backupImported': 'Резервная копия импортирована.',
    'message.appReset': 'Приложение сброшено.',
    'message.appResetFailed': 'Не удалось сбросить локальные данные приложения.',
    'message.balanceUpdated': 'Баланс обновлён.',
    'message.cashMovementAmountRequired': 'Введите сумму больше 0.',
    'message.cashMovementSaved': 'Движение денег сохранено.',
    'message.categoryDuplicate': 'Категория с таким названием уже существует.',
    'message.categoryInUse': 'Эта категория уже используется в сохранённых расходах.',
    'message.categoryNameRequired': 'Нужно название категории.',
    'message.categorySystemDelete': 'Системные категории нельзя удалять.',
    'message.categorySystemEdit': 'Системные категории нельзя редактировать.',
    'message.checkInSaved': 'Чек-ин сохранён.',
    'message.checkpointDeleted': 'Чекпоинт удалён.',
    'message.checkpointMarked': 'Чекпоинт отмечен: {status}.',
    'message.checkpointPaidNow': '{title} на {date} отмечен как оплаченный сейчас.',
    'message.checkpointOccurrenceMarked': 'Событие на {date} отмечено: {status}.',
    'message.checkpointSaved': 'Чекпоинт сохранён.',
    'message.checkpointRescheduled': 'Чекпоинт перенесён.',
    'message.chooseCheckpointDate': 'Выберите дату чекпоинта.',
    'message.invalidBackupJson': 'Некорректный JSON резервной копии.',
    'message.monthlyDayInvalid': 'Для ежемесячного чекпоинта нужен день от 1 до 31.',
    'message.purchaseAmountRequired': 'Введите сумму покупки больше 0.',
    'message.purchaseSaved': 'Покупка сохранена как трата.',
    'message.settingsNotLoaded': 'Настройки ещё не загружены.',
    'message.settingsSaved': 'Настройки сохранены.',
    'message.setupSaved': 'Первичная настройка сохранена.',
    'screen.forecast.subtitle': 'Ближайшие дни',
    'screen.forecast.title': 'Прогноз',
    'screen.events.title': 'События',
    'screen.settings.subtitle': 'Локальная модель',
    'screen.settings.title': 'Настройки',
    'screen.setup.subtitle': 'Начните здесь',
    'screen.setup.title': 'Первичная настройка',
    'screen.today.subtitle': 'Безопасный лимит на день',
    'screen.today.title': 'Дашборд',
    'settings.activeTarget': 'Активная цель планирования',
    'settings.activeTargetSuffix': 'активная цель',
    'settings.backup.eyebrow': 'Резервная копия',
    'settings.backup.export': 'Экспорт',
    'settings.backup.file': 'Файл JSON резервной копии',
    'settings.backup.import': 'Импорт',
    'settings.backup.title': 'Экспорт или импорт JSON',
    'settings.checkpointMeta': '{date} · {effect} · {status}',
    'settings.close': 'Закрыть настройки',
    'settings.forecastHorizonDays': 'Горизонт прогноза в днях',
    'settings.includeTodayAsSpendDay': 'Считать сегодня днём трат',
    'settings.lowDailyThreshold': 'Низкий дневной порог',
    'settings.missedCheckInGraceDays': 'Дни без чек-ина до предупреждения',
    'settings.noCheckpoints': 'Чекпоинтов пока нет.',
    'settings.nextOccurrence': 'Следующее событие: {date}',
    'settings.noOverdue': 'Нет платежей, требующих решения.',
    'settings.optionalExpenses': 'Необязательные траты',
    'settings.overdueOutflows': 'Просроченные плановые платежи',
    'settings.planningCheckpoints': 'Плановые чекпоинты',
    'settings.records': 'Записи',
    'settings.recordsCount': 'Чекпоинтов: {count}',
    'settings.recordsSummary': 'Коррекций: {corrections}, чек-инов: {checkIns}',
    'settings.reserveBuffer': 'Резервный буфер',
    'settings.reset.button': 'Сбросить приложение',
    'settings.reset.confirm': 'Сбросить Payday Guard? Все локальные данные, настройки и история будут удалены навсегда. Это действие нельзя отменить.',
    'settings.reset.description': 'Удаляет все локальные записи и возвращает Payday Guard к состоянию новой установки.',
    'settings.reset.eyebrow': 'Сброс',
    'settings.reset.title': 'Начать заново',
    'settings.rules': 'Правила',
    'settings.rulesTitle': 'Настройки дневного лимита',
    'settings.saveSettings': 'Сохранить настройки',
    'settings.targetNextIncome': 'Следующий доход',
    'events.add': 'Добавить событие',
    'events.addTitle': 'Новое событие',
    'events.archived': 'Архивные события',
    'events.closeEditor': 'Закрыть редактор события',
    'events.create': 'Создать событие',
    'events.created': 'Событие создано.',
    'events.deleteConfirm': 'Удалить «{title}»? Сохранённые выполнения этого события тоже будут удалены.',
    'events.description': 'Доходы, платежи и накопления, из которых складывается дневной лимит.',
    'events.edit': 'Изменить',
    'events.editTitle': 'Изменить событие',
    'events.empty': 'Плановых событий пока нет.',
    'events.restore': 'Восстановить',
    'events.saveChanges': 'Сохранить изменения',
    'events.title': 'Ваш финансовый ритм',
    'events.updated': 'Событие обновлено.',
    'status.loadError': 'Не удалось загрузить состояние приложения.',
    'today.affordability.eyebrow': 'Могу ли я это позволить?',
    'today.affordability.newLimit': 'Новый дневной лимит: {amount}',
    'today.affordability.notAffordable': 'Не стоит сейчас',
    'today.affordability.practicalWarning': 'Практическое предупреждение: останется слишком мало пространства.',
    'today.affordability.saveAsExpense': 'Сохранить как трату',
    'today.affordability.shortfall': 'Появится нехватка денег к {date}.',
    'today.affordability.technical': 'Если потратить {amount} сейчас, дневной лимит станет {limit} до {date}.',
    'today.affordability.technicallyAffordable': 'Технически можно',
    'today.affordability.title': 'Проверить покупку',
    'today.cashMovement.amount': 'Сумма',
    'today.cashMovement.eyebrow': 'Быстро обновить баланс',
    'today.cashMovement.inflow': 'Приход',
    'today.cashMovement.note': 'Комментарий (необязательно)',
    'today.cashMovement.notePlaceholder': 'Что изменилось?',
    'today.cashMovement.now': 'Сейчас',
    'today.cashMovement.outflow': 'Расход',
    'today.cashMovement.save': 'Сохранить движение',
    'today.cashMovement.title': 'Разовый приход или расход',
    'today.attention.eyebrow': 'Что требует внимания',
    'today.balance.confidence': 'Точность: {confidence}',
    'today.balance.eyebrow': 'Оценка баланса',
    'today.checkIn.deltaLess': 'Примерно насколько меньше?',
    'today.checkIn.deltaOver': 'Примерно насколько больше?',
    'today.checkIn.cancel': 'Отмена',
    'today.checkIn.edit': 'Изменить чек-ин',
    'today.checkIn.editTitle': 'Изменить сегодняшний чек-ин',
    'today.checkIn.eyebrow': 'Дневной чек-ин',
    'today.checkIn.over': 'Перерасход',
    'today.checkIn.save': 'Сохранить чек-ин',
    'today.checkIn.saveChanges': 'Сохранить изменения',
    'today.checkIn.savedOver': 'Перерасход на {amount}.',
    'today.checkIn.savedTitle': 'Сегодняшний чек-ин сохранён',
    'today.checkIn.savedUnder': 'Потрачено на {amount} меньше лимита.',
    'today.checkIn.savedWithin': 'Расходы остались в пределах дневного лимита.',
    'today.checkIn.title': 'Как прошёл день?',
    'today.checkIn.under': 'Потратил меньше',
    'today.checkIn.within': 'В пределах лимита',
    'today.checkpoint.amount': 'Сумма',
    'today.checkpoint.date': 'Дата',
    'today.checkpoint.dayOfMonth': 'День месяца',
    'today.checkpoint.eyebrow': 'Чекпоинт',
    'today.checkpoint.monthlyOnDay': 'Ежемесячно, {day} число',
    'today.checkpoint.recurrence': 'Повтор',
    'today.checkpoint.save': 'Сохранить чекпоинт',
    'today.checkpoint.title': 'Добавить доход, платёж или цель',
    'today.checkpoint.titleField': 'Название',
    'today.checkpoint.type': 'Тип',
    'today.correction.eyebrow': 'Коррекция баланса',
    'today.correction.placeholder': 'Текущий реальный баланс',
    'today.correction.title': 'Обновить реальный баланс',
    'today.correction.update': 'Обновить баланс',
    'today.hero.label': 'Можно безопасно потратить сегодня',
    'today.hero.noFutureIncome': 'Нет будущего дохода или активной цели планирования.',
    'today.hero.spendDays': 'Дней трат: {count}',
    'today.hero.until': 'До {date}',
    'today.monthlyShortfall.body': 'Текущий баланс может временно закрыть ближайшие даты, но повторяющийся план теряет деньги каждый месяц. Безопасный лимит остаётся 0, пока не изменятся доход, платежи или даты.',
    'today.monthlyShortfall.eyebrow': 'Месячный разрыв',
    'today.monthlyShortfall.income': 'Ежемесячный доход',
    'today.monthlyShortfall.payments': 'Ежемесячные платежи',
    'today.monthlyShortfall.title': 'Повторяющийся план не сходится на {amount} в месяц',
    'today.overdue.amountLine': '{date} · {amount}',
    'today.overdue.eyebrow': 'Разобрать просроченный платёж',
    'today.overdue.title': 'Эта сумма остаётся защищённой',
    'today.planningTarget.eyebrow': 'Цель планирования',
    'today.planningTarget.fallback': 'Резервное окно',
    'today.planningTarget.nextIncome': 'Следующий доход',
    'today.planningTarget.protectedReserve': 'Защищённый резерв: {amount}',
    'today.planningTarget.windowEnds': 'Окно заканчивается {date}.',
    'today.protected.eyebrow': 'Защищено',
    'today.protected.minimumSurplus': 'Минимальный запас: {amount}',
    'today.risk.currentBalanceMissing': 'Не указан текущий баланс.',
    'today.risk.lowDailyLimit': 'Дневной безопасный лимит ниже заданного порога.',
    'today.risk.monthlyRecurringShortfall': 'Ежемесячные платежи больше ежемесячного дохода на {amount}.',
    'today.risk.overduePayment': 'Просроченный плановый платёж требует решения.',
    'today.risk.projectedNegative': 'Прогнозный баланс станет отрицательным к {date}.',
    'today.risk.protectedUnavailable': 'Защищённых денег не хватает к {date}.',
    'today.setup.currentBalance': 'Текущий баланс',
    'today.setup.incomeAmount': 'Сумма ежемесячного дохода',
    'today.setup.incomeDate': 'Ближайшая дата ежемесячного дохода',
    'today.setup.paymentAmount': 'Сумма ежемесячного платежа',
    'today.setup.paymentDate': 'Ближайшая дата ежемесячного платежа',
    'today.setup.paymentTitle': 'Первый защищённый платёж',
    'today.setup.reserveAmount': 'Сумма резерва',
    'today.setup.reserveDate': 'Дата резерва',
    'today.setup.reserveTitle': 'Опциональная цель резерва',
    'today.setup.save': 'Сохранить настройку',
    'today.upcoming.empty': 'Чекпоинтов пока нет.',
    'today.upcoming.eyebrow': 'Ближайшие защищённые чекпоинты',
    'today.upcoming.nextOccurrence': 'Следующее событие: {date}',
    'today.upcoming.payNow': 'Оплатить сейчас',
  },
  es: {},
}

function interpolate(template: string, variables?: Record<string, string | number>) {
  if (!variables) {
    return template
  }

  return Object.entries(variables).reduce(
    (result, [key, value]) => result.replaceAll(`{${key}}`, String(value)),
    template,
  )
}

export function createTranslator(locale: AppLocale): TranslateFn {
  return (key, variables) => {
    const table = messages[locale] ?? messages.en
    return interpolate(table[key] ?? messages.en[key] ?? key, variables)
  }
}

export function getSystemCategoryName(category: Pick<Category, 'id' | 'isSystem' | 'name'>, t: TranslateFn) {
  if (category.isSystem) {
    return t(`category.system.${category.id}`)
  }

  return category.name
}

function localizeDate(date: string, locale: AppLocale) {
  return formatDateForDisplay(date, resolveIntlLocale(locale))
}

function localizeAmount(amount: string, locale: AppLocale) {
  const parsed = Number(amount)

  if (!Number.isFinite(parsed)) {
    return amount
  }

  return new Intl.NumberFormat(resolveIntlLocale(locale), {
    maximumFractionDigits: 2,
    minimumFractionDigits: Number.isInteger(parsed) ? 0 : 2,
  }).format(parsed)
}

export function localizeAppMessage(message: string, locale: AppLocale, t: TranslateFn) {
  if (message === 'Unknown startup error' || message === 'Unknown refresh error') {
    return t('status.loadError')
  }

  if (message === 'Current balance is missing.') {
    return t('today.risk.currentBalanceMissing')
  }

  if (message === 'Daily safe limit is below the configured low threshold.') {
    return t('today.risk.lowDailyLimit')
  }

  const monthlyRecurringShortfallMatch = message.match(
    /^Monthly recurring checkpoints spend (.+) more than monthly recurring income\.$/,
  )
  if (monthlyRecurringShortfallMatch) {
    return t('today.risk.monthlyRecurringShortfall', {
      amount: localizeAmount(monthlyRecurringShortfallMatch[1] ?? '', locale),
    })
  }

  if (message === 'No future income or active target is scheduled.') {
    return t('today.hero.noFutureIncome')
  }

  if (message === 'An overdue planned payment needs resolution.') {
    return t('today.risk.overduePayment')
  }

  if (message === 'Purchase amount must be greater than zero.') {
    return t('message.purchaseAmountRequired')
  }

  if (message === 'Invalid backup JSON.') {
    return t('message.invalidBackupJson')
  }

  if (message === 'Category name is required.') {
    return t('message.categoryNameRequired')
  }

  if (message === 'A category with this name already exists.') {
    return t('message.categoryDuplicate')
  }

  if (message === 'System categories cannot be edited.') {
    return t('message.categorySystemEdit')
  }

  if (message === 'System categories cannot be deleted.') {
    return t('message.categorySystemDelete')
  }

  if (message === 'This category is already used by saved expenses.') {
    return t('message.categoryInUse')
  }

  if (message === 'Settings are not loaded yet.') {
    return t('message.settingsNotLoaded')
  }

  if (message === 'Unable to reset local app data.') {
    return t('message.appResetFailed')
  }

  const projectedNegativeMatch = message.match(/^Projected balance turns negative on (.+)\.$/)
  if (projectedNegativeMatch) {
    return t('today.risk.projectedNegative', {
      date: localizeDate(projectedNegativeMatch[1] ?? '', locale),
    })
  }

  const protectedUnavailableMatch = message.match(/^Protected money is not available on (.+)\.$/)
  if (protectedUnavailableMatch) {
    return t('today.risk.protectedUnavailable', {
      date: localizeDate(protectedUnavailableMatch[1] ?? '', locale),
    })
  }

  const shortfallMatch = message.match(/^This creates a shortfall on (.+)\.$/)
  if (shortfallMatch) {
    return t('today.affordability.shortfall', {
      date: localizeDate(shortfallMatch[1] ?? '', locale),
    })
  }

  const technicalMatch = message.match(/^If you spend (.+) now, your daily limit becomes (.+) until (.+)\.$/)
  if (technicalMatch) {
    return t('today.affordability.technical', {
      amount: technicalMatch[1] ?? '',
      limit: technicalMatch[2] ?? '',
      date: localizeDate(technicalMatch[3] ?? '', locale),
    })
  }

  return message
}
