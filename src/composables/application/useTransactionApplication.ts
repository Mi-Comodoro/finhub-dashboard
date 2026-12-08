import type { FetchError } from 'ofetch'

import { useIncomeApi } from '@/composables/api/useIncomeApi'
import type { TransactionData } from '@/composables/api/useTransactionApi'
import { useTransactionApi } from '@/composables/api/useTransactionApi'
import { useCategoryApplication } from '@/composables/application/useCategoryApplication'
import { useBudgetStore } from '@/stores/budget.store'
import { useCategoryStore } from '@/stores/categories.store'
import { useFinancesStore } from '@/stores/finances.store'
import { usePlannedSavingStore } from '@/stores/planned-saving.store'
import type { TransactionFilters } from '~/types/domain'

import { useBudgetNotActiveModal } from './useBudgetNotActiveModal'

// Business logic: construir query params
const buildQueryParams = (budgetId: string, filters: Partial<TransactionFilters>): string => {
  const params = new URLSearchParams()

  params.set('budgetId', budgetId)
  if (filters.type) params.set('type', filters.type)
  if (filters.categoryId) params.set('categoryId', filters.categoryId)
  if (filters.dateFrom) params.set('dateFrom', filters.dateFrom)
  if (filters.dateTo) params.set('dateTo', filters.dateTo)
  if (filters.page) params.set('page', String(filters.page))
  if (filters.limit) params.set('limit', String(filters.limit))

  return params.toString()
}

// Business logic: user-facing reason returned by the BFF (already translated to Spanish)
const getErrorReason = (error: FetchError): string | undefined => {
  const data = error?.data as { message?: string } | undefined
  return typeof data?.message === 'string' ? data.message : undefined
}

// Business logic: manejo de errores
const createErrorMessage = (error: FetchError) => {
  if (error.status === 401) {
    return {
      status: error.status,
      title: 'Tu sesión ha expirado.',
      message: 'Por seguridad, tu sesión ha caducado. Por favor inicia sesión nuevamente.'
    }
  }
  return {
    title: '¡Ups! Algo no salió como esperábamos',
    message:
      'Lo sentimos, no pudimos completar esta acción. Si el problema persiste, contacta a soporte.'
  }
}

export const useTransactionApplication = () => {
  const transactionStore = useTransactionStore()
  const budgetStore = useBudgetStore()
  const categoryStore = useCategoryStore()
  const financesStore = useFinancesStore()
  const plannedSavingStore = usePlannedSavingStore()
  const categoryApplication = useCategoryApplication()
  const transactionApi = useTransactionApi()
  const incomeApi = useIncomeApi()
  const { guardBudget, handleError: handleBudgetNotActive } = useBudgetNotActiveModal()

  const transactions = computed(() => transactionStore.items)
  const pagination = computed(() => transactionStore.pagination)
  const totals = computed(() => transactionStore.totals)
  const isLoading = computed(() => transactionStore.isLoading)

  // Orchestration: fetch transactions by budget
  const fetchByBudget = async (budgetId: string, filters?: Partial<TransactionFilters>) => {
    try {
      transactionStore.setLoading(true)

      if (budgetId) transactionStore.setBudgetId(budgetId)
      if (filters) transactionStore.setFilters(filters)

      const id = budgetId || transactionStore.budgetId

      if (!id) return { success: false, result: null }

      const query = buildQueryParams(id, transactionStore.filters)

      const { success, result } = await transactionApi.getTransactionsByBudget(id, query)

      if (success && result) {
        transactionStore.setItems(result.transactions)
        if (result.pagination) transactionStore.setPagination(result.pagination)
      }

      return { success, result }
    } catch (err) {
      transactionStore.setError(createErrorMessage(err as FetchError))
      return { success: false, result: null }
    } finally {
      transactionStore.setLoading(false)
    }
  }

  // Orchestration: reload with current filters
  /*   const reload = async () => {
    if (!transactionStore.budgetId) return
    return fetchByBudget(transactionStore.budgetId)
  } */

  const fetchTransaction = async (budgetId: string, filters?: Partial<TransactionFilters>) => {
    await fetchByBudget(budgetId, filters ?? {})
  }

  const fetchTotals = async (
    budgetId: string,
    filters?: Partial<TransactionFilters>,
    keepCurrent = false
  ) => {
    try {
      if (!keepCurrent) transactionStore.setTotals(null)
      const query = buildQueryParams(budgetId, { ...filters, page: undefined, limit: undefined })
      const { success, result } = await transactionApi.getTransactionTotals(budgetId, query)
      if (success && result) transactionStore.setTotals(result)
    } catch {
      // totals are non-critical; silently fail
    }
  }

  // Orchestration: after any create/update/delete the list AND the totals must be reloaded,
  // otherwise cards such as "Total gastos" or "Ingreso recibido" keep the pre-mutation values.
  // Totals use the same filters as the visible list and keep the old value until the new one arrives.
  const refreshAfterMutation = async (budgetId: string) => {
    if (!budgetId) return
    await Promise.all([
      fetchByBudget(budgetId),
      fetchTotals(budgetId, transactionStore.filters, true)
    ])
  }

  // Business rule: available balance = real income - real expenses - separated savings
  // (contributed + pending to contribute).
  // Calculated over the whole budget (no page filters) so it cannot be skewed by the UI.
  const getAvailableBalance = async (budgetId: string) => {
    if (!budgetId) return { success: false, balance: 0, hasIncome: false }
    try {
      const { success, result } = await transactionApi.getTransactionTotals(
        budgetId,
        buildQueryParams(budgetId, {})
      )
      if (!success || !result) return { success: false, balance: 0, hasIncome: false }
      const balance =
        Number(result.income ?? 0) +
        Number(result.carriedIn ?? 0) -
        Number(result.carriedOut ?? 0) -
        Number(result.expense ?? 0) -
        Number(result.savings ?? 0) -
        Number(result.reserved ?? 0)
      // El saldo traído del mes anterior también se puede gastar
      const hasIncome = Number(result.countIncome ?? 0) > 0 || Number(result.carriedIn ?? 0) > 0
      return { success: true, balance, hasIncome }
    } catch {
      return { success: false, balance: 0, hasIncome: false }
    }
  }

  // Business rule: an expense (or an out-of-plan saving) cannot exceed the available balance.
  const validateSufficientBalance = async (budgetId: string, amount: number) => {
    const { success, balance, hasIncome } = await getAvailableBalance(budgetId)
    if (!success) return { valid: false, reason: 'unavailable' as const, balance: 0 }
    if (!hasIncome) return { valid: false, reason: 'no-income' as const, balance }
    if (amount > balance) return { valid: false, reason: 'insufficient' as const, balance }
    return { valid: true, reason: null, balance }
  }

  const setBudgetId = (budgetId: string) => {
    transactionStore.setBudgetId(budgetId)
  }

  const loadInitialData = async (financeId: string, year: number) => {
    try {
      const { useBudgetActions } = await import('./useBudgetActions')
      const { fetchBudgets } = useBudgetActions()
      await fetchBudgets(financeId, year)
      await categoryApplication.fetchCategories()
      return { success: true }
    } catch (error) {
      console.error('Error loading initial data:', error)
      return { success: false }
    }
  }

  const MONTH_NAMES = [
    'enero',
    'febrero',
    'marzo',
    'abril',
    'mayo',
    'junio',
    'julio',
    'agosto',
    'septiembre',
    'octubre',
    'noviembre',
    'diciembre'
  ]

  const currency = computed(() => financesStore.defaultCurrency)
  const financeId = computed(() => financesStore.profile?.id ?? '')
  const budgetSelected = computed(() => budgetStore.budgetSelected)
  const budgetPlans = computed(() => budgetStore.budgetPlans)
  const currentMonthBudget = computed(() => {
    const now = new Date()
    const month = MONTH_NAMES[now.getMonth()]
    const year = now.getFullYear()
    return (
      budgetStore.budgetPlans.find(p => p.month.toLowerCase() === month && p.year === year) ?? null
    )
  })
  const budgetOptions = computed(() =>
    budgetStore.budgetPlans.map(item => ({
      label: replaceUnderscoresWithSpaces(item.name),
      value: item.id,
      selectable: true
    }))
  )

  const categoryOptions = computed(() =>
    categoryStore.categories.map(item => ({
      label: item.isSelectable ? item.name : item.name.toUpperCase(),
      value: item.id,
      disabled: !item.isSelectable
    }))
  )

  // Orchestration: create transaction
  const createTransaction = async (data: Record<string, unknown>) => {
    if (guardBudget(String(data['budgetId'] ?? ''))) {
      return { success: false, message: undefined as string | undefined, budgetNotActive: true }
    }
    try {
      transactionStore.setLoading(true)
      const { success } = await transactionApi.createTransaction(data as unknown as TransactionData)

      if (!success) {
        transactionStore.setError({
          title: 'Error al crear transacción',
          message: 'No se pudo crear la transacción'
        })
      } else {
        const budgetId = String(data['budgetId'] ?? '') || transactionStore.budgetId
        await refreshAfterMutation(budgetId)
      }

      return { success, message: undefined as string | undefined, budgetNotActive: false }
    } catch (err) {
      transactionStore.setError(createErrorMessage(err as FetchError))
      if (handleBudgetNotActive(err)) {
        return { success: false, message: undefined as string | undefined, budgetNotActive: true }
      }
      return { success: false, message: getErrorReason(err as FetchError), budgetNotActive: false }
    } finally {
      transactionStore.setLoading(false)
    }
  }

  // Orchestration: additional (unplanned) income. The server saves the income and, when asked,
  // its savings plan (per-goal split, pause and rounding as in "Recibir") in a single step.
  const createUnplannedIncome = async (
    data: {
      amount: number
      source: string
      budgetId: string
      date: string
      categoryId?: string
      description?: string
    },
    createSavingsPlan: boolean
  ) => {
    if (guardBudget(data.budgetId)) {
      return { success: false, message: undefined as string | undefined, budgetNotActive: true }
    }
    try {
      transactionStore.setLoading(true)

      const { success } = await incomeApi.createUnplannedIncome({ ...data, createSavingsPlan })

      if (!success) {
        transactionStore.setError({
          title: 'Error al crear ingreso',
          message: 'No se pudo registrar el ingreso'
        })
        return { success: false, message: undefined as string | undefined, budgetNotActive: false }
      }

      if (createSavingsPlan && data.budgetId) {
        await plannedSavingStore.fetchByBudget(data.budgetId)
      }
      await refreshAfterMutation(data.budgetId || transactionStore.budgetId)

      return { success: true, message: undefined as string | undefined, budgetNotActive: false }
    } catch (err) {
      transactionStore.setError(createErrorMessage(err as FetchError))
      if (handleBudgetNotActive(err)) {
        return { success: false, message: undefined as string | undefined, budgetNotActive: true }
      }
      return { success: false, message: getErrorReason(err as FetchError), budgetNotActive: false }
    } finally {
      transactionStore.setLoading(false)
    }
  }

  // Orchestration: update transaction
  const updateTransaction = async (id: string, data: Record<string, unknown>) => {
    if (guardBudget(transactionStore.budgetId)) return { success: false, budgetNotActive: true }
    try {
      transactionStore.setLoading(true)
      const { success } = await transactionApi.updateTransaction(
        id,
        data as unknown as Partial<TransactionData>
      )

      if (!success) {
        transactionStore.setError({
          title: 'Error al actualizar transacción',
          message: 'No se pudo actualizar la transacción'
        })
      } else {
        await refreshAfterMutation(transactionStore.budgetId)
      }

      return { success, budgetNotActive: false }
    } catch (err) {
      transactionStore.setError(createErrorMessage(err as FetchError))
      return { success: false, budgetNotActive: handleBudgetNotActive(err) }
    } finally {
      transactionStore.setLoading(false)
    }
  }

  // Orchestration: delete transaction
  const deleteTransaction = async (id: string) => {
    try {
      transactionStore.setLoading(true)
      const { success } = await transactionApi.deleteTransaction(id)

      if (!success) {
        transactionStore.setError({
          title: 'Error al eliminar transacción',
          message: 'No se pudo eliminar la transacción'
        })
      } else {
        await refreshAfterMutation(transactionStore.budgetId)
      }

      return { success }
    } catch (err) {
      transactionStore.setError(createErrorMessage(err as FetchError))
      return { success: false }
    } finally {
      transactionStore.setLoading(false)
    }
  }

  return {
    transactions,
    pagination,
    totals,
    isLoading,
    currency,
    financeId,
    budgetSelected,
    budgetPlans,
    currentMonthBudget,
    budgetOptions,
    categoryOptions,
    fetchTransaction,
    fetchTotals,
    getAvailableBalance,
    validateSufficientBalance,
    loadInitialData,
    setBudgetId,
    fetchByBudget,
    refreshAfterMutation,
    createTransaction,
    createUnplannedIncome,
    updateTransaction,
    deleteTransaction
  }
}
