import type { PlannedIncomeSummary, PlannedSavingSummary } from '~/types/domain'

export function useIncomeApi() {
  const getCurrentIncome = async (year: number, month: number) =>
    $fetch<{ success: boolean; result: unknown }>('/api/incomes/current', {
      query: { year, month }
    })

  const getPlannedIncomes = async () =>
    $fetch<{ success: boolean; result: PlannedIncomeSummary[] }>('/api/planned-incomes')

  const getPlannedIncomesByBudget = async (budgetId: string) =>
    $fetch<{ success: boolean; result: PlannedIncomeSummary[] }>(
      `/api/planned-incomes/by-budget/${budgetId}`
    )

  const markPlannedIncomeAsReceived = async (id: string) =>
    $fetch<{
      success: boolean
      result: {
        plannedIncome: PlannedIncomeSummary | null
        plannedSavings: PlannedSavingSummary[]
      } | null
    }>(`/api/planned-incomes/${id}`, { method: 'PATCH' })

  const updatePlannedIncome = async (id: string, data: Record<string, unknown>) =>
    $fetch<{ success: boolean; result: unknown }>(`/api/planned-incomes/${id}`, {
      method: 'PATCH',
      body: data
    })

  const createPlannedIncome = async (data: Record<string, unknown>) =>
    $fetch<{ success: boolean; result: PlannedIncomeSummary }>('/api/planned-incomes', {
      method: 'POST',
      body: data
    })

  // Ingreso adicional: el servidor guarda el ingreso y, si se pide, su plan de ahorro en un solo paso
  const createUnplannedIncome = async (data: {
    amount: number
    source: string
    budgetId: string
    date: string
    categoryId?: string
    description?: string
    createSavingsPlan: boolean
  }) =>
    $fetch<{ success: boolean; result: unknown }>('/api/planned-incomes/unplanned', {
      method: 'POST',
      body: data
    })

  const deletePlannedIncome = async (id: string) =>
    $fetch<{ success: boolean; result: { id: string } }>(`/api/planned-incomes/${id}`, {
      method: 'DELETE'
    })

  return {
    getCurrentIncome,
    getPlannedIncomes,
    getPlannedIncomesByBudget,
    markPlannedIncomeAsReceived,
    updatePlannedIncome,
    createPlannedIncome,
    createUnplannedIncome,
    deletePlannedIncome
  }
}
