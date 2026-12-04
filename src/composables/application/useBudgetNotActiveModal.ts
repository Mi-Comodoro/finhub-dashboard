import { ref } from 'vue'

import { useBudgetStore } from '@/stores/budget.store'
import { isBudgetNotActiveError } from '@/utils/budget-not-active'

// Shared by every caller: one modal, mounted once in the dashboard layout
const isOpen = ref(false)

export const useBudgetNotActiveModal = () => {
  const budgetStore = useBudgetStore()

  const open = () => {
    isOpen.value = true
  }

  const close = () => {
    isOpen.value = false
  }

  // Before sending: a closed budget never accepts changes. Only CLOSED is checked locally because
  // PLANNED/ACTIVE can be stale on screen; for those the server answer is the source of truth.
  const guardBudget = (budgetId?: string): boolean => {
    if (!budgetId) return false
    const budget =
      [...budgetStore.budgetPlans, budgetStore.currentBudgetPlan, budgetStore.budgetSelected].find(
        item => item?.id === budgetId
      ) ?? null
    if (budget?.status !== 'CLOSED') return false
    open()
    return true
  }

  // After a failure: opens the modal when the reason is the budget not being active
  const handleError = (error: unknown): boolean => {
    if (!isBudgetNotActiveError(error)) return false
    open()
    return true
  }

  return { isOpen, open, close, guardBudget, handleError }
}
