import { type FormEvent, type KeyboardEvent, useEffect, useRef, useState } from 'react'

import type { TodayScreenController } from '@/features/today/hooks/useTodayScreenController'
import { readNumber } from '@/features/today/lib/today-screen-model'
import { formatAmount } from '@/shared/lib/format'
import { BottomSheetModal } from '@/shared/ui/BottomSheetModal'
import { Button } from '@/shared/ui/Button'
import { Inline } from '@/shared/ui/Inline'
import { Surface } from '@/shared/ui/Surface'
import { TextInput } from '@/shared/ui/TextInput'
import { Typography } from '@/shared/ui/Typography'

import styles from '../TodayScreen.module.css'

interface DetailedExpenseFormProps {
  expenseForm: TodayScreenController['detailedExpenseForm']
  i18n: TodayScreenController['i18n']
  isSaving: boolean
}

export function DetailedExpenseForm({
  expenseForm,
  i18n,
  isSaving,
}: DetailedExpenseFormProps) {
  const { intlLocale, t, translateCategoryName } = i18n
  const amountInputRef = useRef<HTMLInputElement>(null)
  const categoryNameInputRef = useRef<HTMLInputElement>(null)
  const [amount, setAmount] = useState('')
  const [categoryName, setCategoryName] = useState('')
  const [isAddingCategory, setIsAddingCategory] = useState(false)
  const [isCategorySaving, setIsCategorySaving] = useState(false)
  const [isOpen, setIsOpen] = useState(false)
  const [pendingDeleteCategoryId, setPendingDeleteCategoryId] = useState<string | null>(null)
  const [selectedCategoryId, setSelectedCategoryId] = useState('other')
  const selectedCategory = expenseForm.categories.find((category) => category.id === selectedCategoryId)
  const pendingDeleteCategory = expenseForm.categories.find(
    (category) => category.id === pendingDeleteCategoryId,
  )

  useEffect(() => {
    if (isAddingCategory) {
      categoryNameInputRef.current?.focus()
    }
  }, [isAddingCategory])

  function resetForm() {
    setAmount('')
    setCategoryName('')
    setIsAddingCategory(false)
    setIsCategorySaving(false)
    setPendingDeleteCategoryId(null)
    setSelectedCategoryId('other')
    expenseForm.clearAmountError()
    expenseForm.clearCategoryError()
    expenseForm.clearCategoryNameError()
  }

  function updateAmount(value: string) {
    setAmount(value.replaceAll(',', '.'))
    expenseForm.clearAmountError()
  }

  async function submitExpense(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const saved = await expenseForm.save(readNumber(amount), selectedCategoryId)

    if (saved) {
      setIsOpen(false)
    }
  }

  async function addCustomCategory() {
    setIsCategorySaving(true)

    try {
      const category = await expenseForm.addCategory(categoryName)

      if (category) {
        setSelectedCategoryId(category.id)
        setCategoryName('')
        setIsAddingCategory(false)
      }
    } catch {
      // The app-level transient notice presents storage validation failures.
    } finally {
      setIsCategorySaving(false)
    }
  }

  async function deleteCustomCategory() {
    if (!pendingDeleteCategoryId) {
      return
    }

    setIsCategorySaving(true)

    try {
      const deleted = await expenseForm.deleteCategory(pendingDeleteCategoryId)

      if (deleted) {
        setSelectedCategoryId('other')
        setPendingDeleteCategoryId(null)
      }
    } catch {
      // The app-level transient notice presents protected-category failures.
    } finally {
      setIsCategorySaving(false)
    }
  }

  function handleCategoryNameKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key !== 'Enter') {
      return
    }

    event.preventDefault()
    void addCustomCategory()
  }

  return (
    <>
      <Surface as="section" className={styles.detailedExpenseCard} radius="lg">
        <div className={styles.detailedExpenseSummary}>
          <div>
            <Typography as="h3" size="label" weight="bold">
              {t('today.expense.title')}
            </Typography>
            <Typography size="caption" tone="muted">
              {expenseForm.expenseCount > 0
                ? t('today.expense.summary', {
                    amount: formatAmount(expenseForm.spentAmount, intlLocale),
                    count: expenseForm.expenseCount,
                  })
                : t('today.expense.empty')}
            </Typography>
          </div>
          <div className={styles.detailedExpenseLimit}>
            <Typography numeric size="title" weight="bold">
              {formatAmount(expenseForm.limitSnapshot, intlLocale)}
            </Typography>
            <Typography size="caption" tone="muted">{t('today.expense.dayStartLimit')}</Typography>
          </div>
        </div>
        <Button
          className={styles.fullAction}
          disabled={isSaving}
          size="sm"
          onClick={() => setIsOpen(true)}
        >
          <Typography as="span" size="caption" tone="inverse" weight="semibold">
            {t('today.expense.add')}
          </Typography>
        </Button>
      </Surface>

      <BottomSheetModal
        closeLabel={t('today.expense.close')}
        initialFocusRef={amountInputRef}
        open={isOpen}
        title={t('today.expense.modalTitle')}
        onAfterClose={resetForm}
        onOpenChange={setIsOpen}
      >
        <form className={styles.expenseSheet} onSubmit={submitExpense}>
          <TextInput
            aria-invalid={expenseForm.amountInvalid || undefined}
            ref={amountInputRef}
            inputMode="decimal"
            label={t('today.expense.amount')}
            placeholder="0"
            value={amount}
            variant="amount"
            onChange={(event) => updateAmount(event.target.value)}
          />

          <fieldset
            aria-invalid={expenseForm.categoryInvalid || undefined}
            className={styles.expenseCategoryFieldset}
          >
            <Typography as="legend" className={styles.expenseCategoryLegend} weight="semibold">
              {t('today.expense.category')}
            </Typography>
            <div className={styles.expenseCategoryGrid}>
              {expenseForm.categories.map((category) => {
                const selected = selectedCategoryId === category.id

                return (
                  <Button
                    aria-pressed={selected}
                    className={styles.expenseCategory}
                    data-kind={category.kind}
                    key={category.id}
                    variant="ghost"
                    onClick={() => {
                      setSelectedCategoryId(category.id)
                      setPendingDeleteCategoryId(null)
                      expenseForm.clearCategoryError()
                    }}
                  >
                    <span aria-hidden="true" className={styles.expenseCategoryDot} />
                    <Typography as="span" size="caption" weight="semibold">
                      {translateCategoryName(category)}
                    </Typography>
                  </Button>
                )
              })}
            </div>

            <Inline gap="sm" wrap>
              <Button
                disabled={isCategorySaving}
                size="sm"
                variant="secondary"
                onClick={() => {
                  setPendingDeleteCategoryId(null)
                  setIsAddingCategory(true)
                }}
              >
                <Typography as="span" className={styles.inheritText} size="caption" weight="semibold">
                  {t('today.expense.categoryAdd')}
                </Typography>
              </Button>
              {selectedCategory && !selectedCategory.isSystem ? (
                <Button
                  disabled={isCategorySaving}
                  size="sm"
                  variant="ghost"
                  onClick={() => {
                    setIsAddingCategory(false)
                    setPendingDeleteCategoryId(selectedCategory.id)
                  }}
                >
                  <Typography as="span" size="caption" weight="semibold">
                    {t('today.expense.categoryDelete')}
                  </Typography>
                </Button>
              ) : null}
            </Inline>

            {isAddingCategory ? (
              <Surface className={styles.expenseCategoryEditor} radius="md" tone="soft">
                <TextInput
                  aria-invalid={expenseForm.categoryNameInvalid || undefined}
                  ref={categoryNameInputRef}
                  label={t('today.expense.categoryName')}
                  value={categoryName}
                  onChange={(event) => {
                    setCategoryName(event.target.value)
                    expenseForm.clearCategoryNameError()
                  }}
                  onKeyDown={handleCategoryNameKeyDown}
                />
                <Inline gap="sm" justify="end" wrap>
                  <Button
                    disabled={isCategorySaving}
                    size="sm"
                    variant="ghost"
                    onClick={() => {
                      setCategoryName('')
                      setIsAddingCategory(false)
                      expenseForm.clearCategoryNameError()
                    }}
                  >
                    <Typography as="span" size="caption" weight="semibold">
                      {t('today.expense.categoryAddCancel')}
                    </Typography>
                  </Button>
                  <Button
                    disabled={isCategorySaving}
                    loading={isCategorySaving}
                    loadingLabel={t('common.saving')}
                    size="sm"
                    onClick={() => void addCustomCategory()}
                  >
                    <Typography as="span" size="caption" tone="inverse" weight="semibold">
                      {t('today.expense.categoryAddAction')}
                    </Typography>
                  </Button>
                </Inline>
              </Surface>
            ) : null}

            {pendingDeleteCategory ? (
              <Surface className={styles.expenseCategoryEditor} radius="md" tone="soft">
                <Typography weight="semibold">
                  {t('today.expense.categoryDeleteQuestion', {
                    name: translateCategoryName(pendingDeleteCategory),
                  })}
                </Typography>
                <Inline gap="sm" justify="end" wrap>
                  <Button
                    disabled={isCategorySaving}
                    size="sm"
                    variant="ghost"
                    onClick={() => setPendingDeleteCategoryId(null)}
                  >
                    <Typography as="span" size="caption" weight="semibold">
                      {t('common.cancel')}
                    </Typography>
                  </Button>
                  <Button
                    disabled={isCategorySaving}
                    loading={isCategorySaving}
                    loadingLabel={t('common.saving')}
                    size="sm"
                    variant="danger"
                    onClick={() => void deleteCustomCategory()}
                  >
                    <Typography as="span" className={styles.inheritText} size="caption" weight="semibold">
                      {t('today.expense.categoryDeleteConfirm')}
                    </Typography>
                  </Button>
                </Inline>
              </Surface>
            ) : null}
          </fieldset>

          <Button
            className={styles.fullAction}
            disabled={isSaving}
            loading={isSaving}
            loadingLabel={t('common.saving')}
            size="lg"
            type="submit"
          >
            <Typography as="span" tone="inverse" weight="semibold">
              {t('today.expense.save')}
            </Typography>
          </Button>
        </form>
      </BottomSheetModal>
    </>
  )
}
