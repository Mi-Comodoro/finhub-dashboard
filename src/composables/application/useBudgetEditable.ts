import { useBudgetStore } from '@/stores/budget.store'
import { useUserStore } from '@/stores/user.store'
import type { BudgetEditableInput } from '@/utils/budget-editable'
import {
  getBudgetBlockReason,
  getBudgetHint,
  isBudgetEditable,
  isBudgetMonthPast
} from '@/utils/budget-editable'

// Wires the pure budget rules with the stores: the budget in the store and the user's time zone
// (profile); without one the browser's local time is used.
export const useBudgetEditable = () => {
  const budgetStore = useBudgetStore()
  const userStore = useUserStore()

  const findBudget = (budgetId?: string): BudgetEditableInput | null => {
    if (!budgetId) return null
    return (
      [...budgetStore.budgetPlans, budgetStore.currentBudgetPlan, budgetStore.budgetSelected].find(
        item => item?.id === budgetId
      ) ?? null
    )
  }

  const editable = (budget: BudgetEditableInput | null | undefined) =>
    isBudgetEditable(budget, userStore.timezone)

  const hintFor = (budget: BudgetEditableInput | null | undefined) =>
    getBudgetHint(getBudgetBlockReason(budget, userStore.timezone))

  const isMonthPast = (budget: BudgetEditableInput | null | undefined) =>
    isBudgetMonthPast(budget, userStore.timezone)

  // Unknown budget (not loaded yet) is not blocked: the server has the last word
  const isEditableById = (budgetId?: string) => {
    const budget = findBudget(budgetId)
    return !budget || editable(budget)
  }

  const hintById = (budgetId?: string) => {
    const budget = findBudget(budgetId)
    return budget ? hintFor(budget) : undefined
  }

  return { findBudget, isEditable: editable, isMonthPast, hint: hintFor, isEditableById, hintById }
}
