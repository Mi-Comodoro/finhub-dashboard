import { ref } from 'vue'

import { useBudgetEditable } from '@/composables/application/useBudgetEditable'
import { useFeedback } from '@/composables/useFeedBack'
import { isBudgetNotActiveError } from '@/utils/budget-not-active'

// Shared by every caller: one modal, mounted once in the dashboard layout
const isOpen = ref(false)

export const useBudgetNotActiveModal = () => {
  const { findBudget, isEditable, hint } = useBudgetEditable()
  const { error } = useFeedback()

  const open = () => {
    isOpen.value = true
  }

  const close = () => {
    isOpen.value = false
  }

  // Before sending: a budget that is not editable (same rule as the disabled controls) is not sent.
  // The modal is only the safety net when the server rejects, so here the hint goes in a toast.
  const guardBudget = (budgetId?: string): boolean => {
    const budget = findBudget(budgetId)
    if (!budget || isEditable(budget)) return false
    error('No se pudo guardar', hint(budget))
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
