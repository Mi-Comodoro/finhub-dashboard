import type { FetchError } from 'ofetch'

import { useAnalyticsApi } from '@/composables/api/useAnalyticsApi'
import { useCategoryApi } from '@/composables/api/useCategoryApi'
import { useTransactionApi } from '@/composables/api/useTransactionApi'
import { useAnalyticsExpensesStore } from '@/stores/analytics-expenses.store'
import { useBudgetStore } from '@/stores/budget.store'
import { useCategoryStore } from '@/stores/categories.store'
import { useFinancesStore } from '@/stores/finances.store'
import type { Currency } from '@/utils/currency'
import type { TransactionSummary } from '~/types/domain'

export interface ExpenseItem extends TransactionSummary {
  categoryType?: string
}

const MONTH_NAMES = [
  'Enero',
  'Febrero',
  'Marzo',
  'Abril',
  'Mayo',
  'Junio',
  'Julio',
  'Agosto',
  'Septiembre',
  'Octubre',
  'Noviembre',
  'Diciembre'
]

export function useAnalyticsExpensesApplication() {
  const analyticsApi = useAnalyticsApi()
  const analyticsExpensesStore = useAnalyticsExpensesStore()
  const transactionApi = useTransactionApi()
  const categoryApi = useCategoryApi()
  const budgetStore = useBudgetStore()
  const categoryStore = useCategoryStore()
  const financesStore = useFinancesStore()

  const ensureBudgetsLoaded = async (year: number) => {
    const hasYearLoaded = budgetStore.budgetPlans.some(b => Number(b.year) === year)
    if (!hasYearLoaded) {
      const { useBudgetActions } = await import('./useBudgetActions')
      const { fetchBudgets } = useBudgetActions()
      await fetchBudgets(financesStore.financeId, year)
    }
  }

  const ensureCategoriesLoaded = async () => {
    if (!categoryStore.categories.length) {
      const response = await categoryApi.getCategories()
      if (response.success && response.result) categoryStore.setCategories(response.result)
    }
  }

  const findBudget = (year: number, month: number) =>
    budgetStore.budgetPlans.find(b => b.month === MONTH_NAMES[month - 1] && b.year === year)

  /** Gastos del periodo agrupados por el servidor: tipo > categoría > subcategoría */
  const fetchExpensesByCategory = async (year: number, month: number) => {
    try {
      await ensureBudgetsLoaded(year)
      const budget = findBudget(year, month)

      // Sin presupuesto en ese mes no hay gastos que agrupar
      if (!budget) {
        analyticsExpensesStore.setBreakdown(null)
        return { success: true as const, breakdown: null }
      }

      const { result } = await analyticsApi.getExpensesByCategory(budget.id, year, month)
      analyticsExpensesStore.setBreakdown(result)
      return { success: true as const, breakdown: result }
    } catch (err) {
      const message =
        (err as FetchError).data?.message ??
        (err as FetchError).statusMessage ??
        'No se pudieron cargar los gastos.'
      analyticsExpensesStore.setBreakdown(null)
      analyticsExpensesStore.setError(message)
      return { success: false as const, message: message as string }
    }
  }

  const fetchExpensesByPeriod = async (year: number, month: number): Promise<ExpenseItem[]> => {
    await ensureBudgetsLoaded(year)
    await ensureCategoriesLoaded()

    const budget = findBudget(year, month)

    if (!budget) return []

    const query = new URLSearchParams({ type: 'expense', limit: '500' }).toString()
    const { success, result } = await transactionApi.getTransactionsByBudget(budget.id, query)

    if (!success || !result) return []

    const categoryTypeMap = new Map(categoryStore.categories.map(c => [c.id, c.type]))

    return result.transactions.map(t => ({
      ...t,
      categoryType: t.category?.id ? categoryTypeMap.get(t.category.id) : undefined
    }))
  }

  const currency = computed(() => financesStore.defaultCurrency as Currency)

  const breakdown = computed(() => analyticsExpensesStore.breakdown)
  const breakdownError = computed(() => analyticsExpensesStore.error)

  return { fetchExpensesByPeriod, fetchExpensesByCategory, breakdown, breakdownError, currency }
}
