import type { FetchError } from 'ofetch'

import { useExpenseApi } from '@/composables/api/useExpenseApi'
import { useExpensesStore } from '@/stores/expense.store'
import { getPercentage } from '@/utils/currency'
import type { ExpenseData } from '~/types/domain'

import { useBudgetNotActiveModal } from './useBudgetNotActiveModal'
import { usePlannedIncomeApplication } from './usePlannedIncomeApplication'

// Business logic: reason returned by the BFF (already translated to Spanish), e.g. a rule rejection
const getErrorReason = (error: unknown): string | undefined => {
  const data = (error as FetchError)?.data as { message?: string } | undefined
  return typeof data?.message === 'string' ? data.message : undefined
}

// Business logic: filtrar parámetros activos
const getActiveFilters = (filters: {
  budgetId: string
  search: string
  status: string
  bucket: string
  page: number
  limit: number
}) => {
  return Object.fromEntries(
    Object.entries(filters).filter(([_, value]) => {
      if (Array.isArray(value)) return value.length > 0
      return value !== '' && value !== null && value !== undefined
    })
  )
}

export const useExpenseApplication = () => {
  const { needsAmount, wantsAmount } = usePlannedIncomeApplication()
  const store = useExpensesStore()
  const expenseApi = useExpenseApi()
  const { guardBudget, handleError: handleBudgetNotActive } = useBudgetNotActiveModal()

  const expenses = computed(() =>
    store.expenses
      .filter(expense => expense.bucket)
      .reduce((acc, expense) => acc + Number(expense.expectedAmount ?? 0), 0)
  )

  const needsAmountCompleted = computed(() =>
    store.expenses
      .filter(item => item.status === 'PAID' && item.bucket === 'needs')
      .reduce((acc, expense) => acc + Number(expense.expectedAmount ?? 0), 0)
  )

  const wantsAmountCompleted = computed(() =>
    store.expenses
      .filter(item => item.status === 'PAID' && item.bucket === 'wants')
      .reduce((acc, expense) => acc + Number(expense.expectedAmount ?? 0), 0)
  )

  const wantsProgress = computed(() =>
    getPercentage(wantsAmount.value, wantsAmountCompleted.value ?? 0)
  )
  const needsProgress = computed(() =>
    getPercentage(needsAmount.value, needsAmountCompleted.value ?? 0)
  )

  // Orchestration: fetch expenses
  const fetchExpenses = async () => {
    try {
      store.setLoading(true)
      const activeFilters = getActiveFilters(store.filters)
      const { result } = await expenseApi.findAllExpenses(activeFilters)

      store.setExpenses(result.data)
      store.setMeta(result.meta)
    } catch (err) {
      console.error(err)
      store.setError('Error cargando gastos')
    } finally {
      store.setLoading(false)
    }
  }

  // Orchestration: add expense
  const addExpense = async (data: ExpenseData) => {
    // The modal already explains it: no extra message so the form does not add a toast
    if (guardBudget(data.budgetId))
      return { success: false, message: undefined, budgetNotActive: true }
    try {
      store.setLoading(true)
      const { success } = await expenseApi.createExpense(data)

      if (!success) {
        store.setError('Error al crear gastos planificados')
      }
      await fetchExpenses()
      return { success, message: undefined as string | undefined, budgetNotActive: false }
    } catch (err) {
      // e.g. the planned expense does not fit in the expected income minus savings
      store.setError('Error al crear gastos planificados')
      if (handleBudgetNotActive(err)) {
        return { success: false, message: undefined, budgetNotActive: true }
      }
      return { success: false, message: getErrorReason(err), budgetNotActive: false }
    } finally {
      store.setLoading(false)
    }
  }

  // Orchestration: complete expense
  const completeExpense = async (id: string) => {
    try {
      store.setLoading(true)

      const { success, result } = await expenseApi.completeExpense(id)

      if (success && result) {
        store.updateExpenseStatus(id, result.plannedExpense.status)
      }

      return { success, result, message: undefined as string | undefined }
    } catch (err) {
      console.error(err)
      store.setError('Error al marcar gasto como pagado')
      // e.g. paying it would exceed the available balance
      return { success: false, result: null, message: getErrorReason(err) }
    } finally {
      store.setLoading(false)
    }
  }

  // Orchestration: update expense
  const updateExpense = async (id: string, data: Partial<ExpenseData>, budgetId?: string) => {
    if (guardBudget(budgetId ?? data.budgetId)) {
      return { success: false, message: undefined, budgetNotActive: true }
    }
    try {
      store.setLoading(true)
      const { success } = await expenseApi.updateExpense(id, data)

      if (!success) {
        store.setError('Error al actualizar gasto planificado')
      }

      await fetchExpenses()
      return { success, message: undefined as string | undefined, budgetNotActive: false }
    } catch (err) {
      console.error(err)
      store.setError('Error al actualizar gasto planificado')
      if (handleBudgetNotActive(err)) {
        return { success: false, message: undefined, budgetNotActive: true }
      }
      return { success: false, message: getErrorReason(err), budgetNotActive: false }
    } finally {
      store.setLoading(false)
    }
  }

  // Orchestration: delete expense
  const deleteExpense = async (id: string) => {
    try {
      store.setLoading(true)
      const { success } = await expenseApi.deleteExpense(id)

      if (!success) {
        store.setError('Error al eliminar gasto planificado')
      }

      await fetchExpenses()
      return { success }
    } catch (err) {
      console.error(err)
      store.setError('Error al eliminar gasto planificado')
      return { success: false }
    } finally {
      store.setLoading(false)
    }
  }

  return {
    expenses,
    needsProgress,
    wantsProgress,
    needsAmount,
    wantsAmount,
    needsAmountCompleted,
    wantsAmountCompleted,
    fetchExpenses,
    addExpense,
    completeExpense,
    updateExpense,
    deleteExpense
  }
}
