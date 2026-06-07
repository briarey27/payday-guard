import { expect, test, type Page } from '@playwright/test'

function dateInputValue(daysFromToday: number) {
  const date = new Date()
  date.setDate(date.getDate() + daysFromToday)
  return date.toISOString().slice(0, 10)
}

function cardByText(page: Page, text: string) {
  return page.locator('.card, .hero-card').filter({ hasText: text }).first()
}

async function openPrimaryNav(page: Page, name: 'Forecast' | 'Settings' | 'Today') {
  await page.getByLabel('Primary').getByRole('link', { name }).click()
}

async function completeFirstSetup(
  page: Page,
  options: {
    paymentDate?: string
    reserveAmount?: string
  } = {},
) {
  await page.goto('/')

  await expect(page.getByRole('heading', { name: 'First setup' })).toBeVisible()

  if (options.paymentDate) {
    await page.getByLabel('Payment date').fill(options.paymentDate)
  }

  if (options.reserveAmount) {
    await page.getByLabel('Reserve amount').fill(options.reserveAmount)
  }

  await page.getByRole('button', { name: 'Save setup' }).click()

  await expect(page.getByText('Safe to spend today')).toBeVisible()
  await expect(page.locator('.hero-card__value')).toHaveText(/^[\d.,\s]+$/)
}

async function waitForServiceWorker(page: Page) {
  await page.evaluate(async () => {
    if (!('serviceWorker' in navigator)) {
      throw new Error('Service worker API is unavailable.')
    }

    await navigator.serviceWorker.ready
  })
}

test('completes first setup and persists the nearest active planning target', async ({ page }) => {
  await completeFirstSetup(page)

  await expect(cardByText(page, 'Planning target')).toContainText('Rent')
  await expect(cardByText(page, 'Upcoming protected checkpoints')).toContainText('Rent')
  await expect(cardByText(page, 'Upcoming protected checkpoints')).toContainText('Next payday')

  await openPrimaryNav(page, 'Forecast')
  await expect(page.getByRole('heading', { name: 'Forecast' })).toBeVisible()
  await expect(cardByText(page, 'Window end')).toContainText('goal')

  await openPrimaryNav(page, 'Settings')
  await expect(page.getByRole('heading', { exact: true, name: 'Settings' })).toBeVisible()
  await expect(page.getByLabel('Currency')).toHaveCount(0)
  await expect(cardByText(page, 'Records')).toContainText('2 checkpoints')
  await expect(cardByText(page, 'Records')).toContainText('1 corrections, 0 check-ins')
})

test('saves a daily check-in and optional purchase from Today', async ({ page }) => {
  await completeFirstSetup(page)

  await page.getByRole('button', { name: 'Within limit' }).click()
  await expect(page.getByText('Check-in saved.')).toBeVisible()

  const purchaseForm = page.locator('form').filter({ hasText: 'Test a purchase' }).first()
  await purchaseForm.locator('input').fill('10')
  await purchaseForm.getByRole('button', { name: 'Run check' }).click()

  await expect(purchaseForm.getByText('New daily limit')).toBeVisible()
  await purchaseForm.getByRole('button', { name: 'Save as expense' }).click()
  await expect(page.getByText('Purchase saved as expense.')).toBeVisible()

  await openPrimaryNav(page, 'Forecast')
  await expect(cardByText(page, 'History')).toContainText('Daily check-in')
  await expect(cardByText(page, 'History')).toContainText('Optional expense')

  await openPrimaryNav(page, 'Settings')
  await expect(cardByText(page, 'Records')).toContainText('1 corrections, 1 check-ins')
  await expect(cardByText(page, 'Optional expenses')).toContainText('1')
})

test('creates monthly checkpoints without semi-monthly or custom recurrence', async ({ page }) => {
  await completeFirstSetup(page)

  const checkpointForm = page.locator('form').filter({ hasText: 'Add income, payment, or target' }).first()
  await checkpointForm.getByLabel('Title').fill('Salary day 1')
  await checkpointForm.getByLabel('Amount').fill('900')
  await checkpointForm.getByLabel('Type').selectOption('inflow')
  await checkpointForm.getByLabel('Recurrence').selectOption('monthly')
  await checkpointForm.getByLabel('Day of month').fill('1')
  await checkpointForm.getByRole('button', { name: 'Save checkpoint' }).click()

  await expect(cardByText(page, 'Upcoming protected checkpoints')).toContainText('Salary day 1')
  await expect(cardByText(page, 'Upcoming protected checkpoints')).toContainText('Monthly on day 1')
  await expect(checkpointForm.getByLabel('Recurrence')).not.toContainText('Semi')
  await expect(checkpointForm.getByLabel('Recurrence')).not.toContainText('Custom')

  await openPrimaryNav(page, 'Settings')
  const planningCard = cardByText(page, 'Planning checkpoints')
  await expect(planningCard).toContainText('Salary day 1')
  await planningCard.locator('li').filter({ hasText: 'Salary day 1' }).getByRole('button', { name: 'Delete' }).click()
  await expect(planningCard).not.toContainText('Salary day 1')
  await expect(cardByText(page, 'Records')).toContainText('2 checkpoints')
})

test('switches the interface language to Russian from Settings', async ({ page }) => {
  await completeFirstSetup(page)
  await openPrimaryNav(page, 'Settings')

  await page.getByLabel('Language').selectOption('ru')
  await page.getByRole('button', { name: 'Save settings' }).click()

  await expect(page.getByLabel('Основная навигация').getByRole('link', { name: 'Сегодня' })).toBeVisible()
  await expect(page.getByRole('heading', { exact: true, name: 'Настройки' })).toBeVisible()
  await expect(page.getByLabel('Язык')).toHaveValue('ru')
  await expect(page.getByText('Настройки сохранены.')).toBeVisible()

  await page.reload()

  await expect(page.getByLabel('Основная навигация').getByRole('link', { name: 'Сегодня' })).toBeVisible()
  await expect(page.getByRole('heading', { exact: true, name: 'Настройки' })).toBeVisible()
})

test('keeps overdue planned outflows protected until resolved', async ({ page }) => {
  await completeFirstSetup(page, { paymentDate: dateInputValue(-1) })

  await expect(cardByText(page, 'Resolve overdue payment')).toBeVisible()
  await expect(cardByText(page, 'Resolve overdue payment')).toContainText('These amounts stay protected')
  await expect(page.locator('.risk-pill')).toContainText('danger')

  await cardByText(page, 'Resolve overdue payment').getByRole('button', { name: 'Completed' }).click()

  await expect(cardByText(page, 'Resolve overdue payment')).not.toBeVisible()
})

test('exports a backup with the check-in-first tables', async ({ page }) => {
  await completeFirstSetup(page, { reserveAmount: '250' })

  await openPrimaryNav(page, 'Settings')
  await page.getByRole('button', { name: 'Export backup' }).click()

  const backupTextarea = page.getByLabel('Backup JSON')
  await expect(backupTextarea).toHaveValue(/financialCheckpoints/)

  const exportedJson = await backupTextarea.inputValue()
  const payload = JSON.parse(exportedJson) as {
    balanceCorrections: unknown[]
    dailyCheckIns: unknown[]
    financialCheckpoints: unknown[]
    optionalExpenses: unknown[]
    settings: Array<{ activePlanningTargetId?: string }>
    version: number
  }

  expect(payload.version).toBe(3)
  expect(payload.financialCheckpoints).toHaveLength(3)
  expect(payload.balanceCorrections).toHaveLength(1)
  expect(payload.dailyCheckIns).toHaveLength(0)
  expect(payload.optionalExpenses).toHaveLength(0)
  expect(payload.settings[0]?.activePlanningTargetId).toBeTruthy()
  expect(payload.settings[0]).not.toHaveProperty('currency')

  await backupTextarea.fill('{')
  await page.getByRole('button', { name: 'Import backup' }).click()
  await expect(page.getByText('Invalid backup JSON.')).toBeVisible()
  await expect(cardByText(page, 'Records')).toContainText('3 checkpoints')
})

test('loads local data after an offline reload', async ({ page }) => {
  await completeFirstSetup(page)
  await waitForServiceWorker(page)

  await page.context().setOffline(true)
  await page.reload()

  await expect(page.getByText('Safe to spend today')).toBeVisible()
  await expect(cardByText(page, 'Planning target')).toContainText('Rent')
})
