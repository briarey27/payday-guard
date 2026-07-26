import { type FormEvent, useRef, useState } from 'react'

import type { TodayScreenController } from '@/features/today/hooks/useTodayScreenController'
import { readNumber } from '@/features/today/lib/today-screen-model'
import { formatAmount } from '@/shared/lib/format'
import { BottomSheetModal } from '@/shared/ui/BottomSheetModal'
import { Button } from '@/shared/ui/Button'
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
  const [amount, setAmount] = useState('')
  const [isOpen, setIsOpen] = useState(false)
  const [selectedCategoryId, setSelectedCategoryId] = useState('other')

  function resetForm() {
    setAmount('')
    setSelectedCategoryId('other')
    expenseForm.clearAmountError()
    expenseForm.clearCategoryError()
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
