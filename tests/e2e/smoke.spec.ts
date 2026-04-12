import { expect, test, type Locator, type Page } from '@playwright/test'

function todayDateInputValue() {
  return new Date().toISOString().slice(0, 10)
}

async function openApp(page: Page) {
  await page.goto('/')
  await expect(page.getByRole('heading', { name: 'Safe spending' })).toBeVisible()
  await expect(page.getByText('Safe to spend today')).toBeVisible()
}

async function waitForServiceWorker(page: Page) {
  await page.evaluate(async () => {
    if (!('serviceWorker' in navigator)) {
      throw new Error('Service worker API is unavailable.')
    }

    await navigator.serviceWorker.ready
  })
}

async function openTab(page: Page, name: 'Forecast' | 'Stats' | 'Settings' | 'Today') {
  await page.getByRole('link', { name }).click()
}

function cardByHeading(page: Page, heading: string): Locator {
  return page.locator('article').filter({ has: page.getByRole('heading', { name: heading }) }).first()
}

test('loads the demo scenario and navigates across core screens', async ({ page }) => {
  await openApp(page)

  await expect(page.getByRole('button', { name: 'Add expense' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Can I afford it?' })).toBeVisible()

  await openTab(page, 'Forecast')
  await expect(page.getByRole('heading', { name: 'Forecast' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Show 35 days' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'What the next stretch looks like' })).toBeVisible()

  await openTab(page, 'Stats')
  await expect(page.getByRole('heading', { name: 'Category stats' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'What your logged spending looks like' })).toBeVisible()

  await openTab(page, 'Settings')
  await expect(page.getByRole('heading', { name: 'Settings' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'What this device is using right now' })).toBeVisible()
  await expect(page.getByText('3 incomes')).toBeVisible()
  await expect(page.getByText('4 obligations')).toBeVisible()
  await expect(page.getByText('3 expenses')).toBeVisible()
})

test('runs affordability check and saves an expense from Today', async ({ page }) => {
  await openApp(page)

  const quickActionsCard = cardByHeading(page, 'Log spending or test a purchase')

  await page.getByRole('button', { name: 'Can I afford it?' }).click()
  await quickActionsCard.getByLabel('Amount').fill('1')
  await quickActionsCard.getByLabel('Note').fill('E2E coffee')
  await quickActionsCard.getByRole('button', { name: 'Run check' }).click()

  const purchaseCheckCard = page.locator('article').filter({ has: page.getByText('Purchase check') }).first()
  await expect(purchaseCheckCard).toBeVisible()
  await expect(
    purchaseCheckCard.getByRole('heading', {
      name: /Yes, but stay inside the new limit\.|No, this breaks the plan\./,
    }),
  ).toBeVisible()

  await page.getByRole('button', { name: 'Add expense' }).click()
  await quickActionsCard.getByLabel('Amount').fill('23.45')
  await quickActionsCard.getByLabel('Category').selectOption({ label: 'Takeout' })
  await quickActionsCard.getByLabel('Note').fill('E2E snack')
  await quickActionsCard.getByRole('button', { name: 'Save expense' }).click()

  await expect(page.getByText('E2E snack')).not.toBeVisible()

  await openTab(page, 'Settings')
  await expect(page.getByRole('heading', { name: 'Latest logged expenses' })).toBeVisible()
  await expect(page.getByText('E2E snack')).toBeVisible()
  await expect(page.getByText('4 expenses')).toBeVisible()
})

test('creates local records and restores them through backup import', async ({ page }) => {
  await openApp(page)
  await openTab(page, 'Settings')

  const categoryCreateCard = cardByHeading(page, 'Add a custom expense category')
  const incomeCreateCard = cardByHeading(page, 'Add a paycheck or other income')
  const obligationCreateCard = cardByHeading(page, 'Add a mandatory payment')
  const backupCard = cardByHeading(page, 'Export or import local JSON')

  await categoryCreateCard.getByLabel('Name').fill('Pets')
  await categoryCreateCard.getByLabel('Kind').selectOption('optional')
  await categoryCreateCard.getByRole('button', { name: 'Save category' }).click()
  await expect(page.getByText('Pets')).toBeVisible()

  await incomeCreateCard.getByLabel('Title').fill('E2E bonus')
  await incomeCreateCard.getByLabel('Amount').fill('321')
  await incomeCreateCard.getByLabel('Date').fill(todayDateInputValue())
  await incomeCreateCard.getByRole('button', { name: 'Save income' }).click()
  await expect(page.getByText('E2E bonus')).toBeVisible()

  await obligationCreateCard.getByLabel('Title').fill('E2E bill')
  await obligationCreateCard.getByLabel('Amount').fill('55')
  await obligationCreateCard.getByLabel('Due date').fill(todayDateInputValue())
  await obligationCreateCard.getByRole('button', { name: 'Save obligation' }).click()
  await expect(page.getByText('E2E bill')).toBeVisible()

  await backupCard.getByRole('button', { name: 'Export backup' }).click()

  const exportedJson = await backupCard.getByLabel('Exported JSON').inputValue()
  const exportedPayload = JSON.parse(exportedJson) as {
    incomes: Array<{
      amount: number
      createdAt: string
      date: string
      id: string
      recurrence: 'none' | 'monthly' | 'semi-monthly' | 'custom'
      status: 'planned' | 'received'
      title: string
      updatedAt: string
    }>
  }

  const importedAt = new Date().toISOString()
  exportedPayload.incomes.push({
    amount: 777,
    createdAt: importedAt,
    date: todayDateInputValue(),
    id: 'income-imported-e2e',
    recurrence: 'none',
    status: 'planned',
    title: 'Imported bonus',
    updatedAt: importedAt,
  })

  await backupCard.getByLabel('Paste backup JSON').fill(JSON.stringify(exportedPayload, null, 2))
  await backupCard.getByRole('button', { name: 'Import backup' }).click()

  await expect(page.getByText('Imported bonus')).toBeVisible()
})

test('keeps local data available after an offline reload', async ({ page }) => {
  await openApp(page)
  await waitForServiceWorker(page)

  await openTab(page, 'Settings')

  const categoryCreateCard = cardByHeading(page, 'Add a custom expense category')
  await categoryCreateCard.getByLabel('Name').fill('Offline pets')
  await categoryCreateCard.getByLabel('Kind').selectOption('optional')
  await categoryCreateCard.getByRole('button', { name: 'Save category' }).click()
  await expect(page.getByText('Offline pets')).toBeVisible()

  await page.reload()
  await expect(page.getByRole('heading', { name: 'Settings' })).toBeVisible()

  await page.context().setOffline(true)
  await page.reload()

  await expect(page.getByRole('heading', { name: 'Settings' })).toBeVisible()
  await expect(page.getByText('Offline pets')).toBeVisible()
})

test('switches the UI language and keeps it after reload', async ({ page }) => {
  await openApp(page)
  await openTab(page, 'Settings')

  const rulesCard = page.locator('article').filter({ has: page.locator('select[name="locale"]') }).first()

  await rulesCard.locator('select[name="locale"]').selectOption('ru')
  await rulesCard.getByRole('button', { name: 'Save rules' }).click()

  await expect(page.getByRole('link', { name: 'Сегодня' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Настройки' })).toBeVisible()
  await expect(rulesCard.getByRole('button', { name: 'Сохранить правила' })).toBeVisible()

  await rulesCard.locator('select[name="locale"]').selectOption('es')
  await rulesCard.getByRole('button', { name: 'Сохранить правила' }).click()

  await expect(page.getByRole('link', { name: 'Hoy' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Configuración' })).toBeVisible()
  await expect(rulesCard.getByRole('button', { name: 'Guardar reglas' })).toBeVisible()

  await page.reload()

  await expect(page.getByRole('link', { name: 'Hoy' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Configuración' })).toBeVisible()
})
