import { useBudgetApi } from '@/composables/api/useBudgetApi'
import { useSavingsApi } from '@/composables/api/useSavingsApi'
import { useFinancesStore } from '@/stores/finances.store'
import type { PlannedSaving } from '@/types/api'

export interface LateSaving {
  id: string
  amount: number
  month: string
  year: number
}

type BudgetRow = { id: string; month: string; year: number; status: string }

export function useLateContributionApplication() {
  const financesStore = useFinancesStore()
  const { getBudgets } = useBudgetApi()
  const { contributeLate } = useSavingsApi()

  // Solo los pendientes de un presupuesto ya cerrado: el resto se aporta desde su mes
  const findLateSavings = async (savings: PlannedSaving[]) => {
    const pending = savings.filter(s => s.status === 'pending')
    const financeId = financesStore.profile?.id
    if (!pending.length || !financeId) return { success: true, result: [] as LateSaving[] }

    try {
      // El listado de presupuestos es por año
      const years = [...new Set(pending.map(s => new Date(s.date).getUTCFullYear()))]
      const responses = await Promise.all(years.map(year => getBudgets(financeId, year)))
      const closed = new Map(
        responses
          .flatMap(r => (r.result ?? []) as BudgetRow[])
          .filter(b => b.status === 'CLOSED')
          .map(b => [b.id, b])
      )
      const result = pending.flatMap(s => {
        const budget = closed.get(s.budgetId)
        return budget
          ? [{ id: s.id, amount: Number(s.amount), month: budget.month, year: budget.year }]
          : []
      })
      return { success: true, result }
    } catch {
      return { success: false, result: [] as LateSaving[] }
    }
  }

  const registerLateContribution = async (id: string) => {
    try {
      const { success } = await contributeLate(id)
      return { success }
    } catch (error) {
      return { success: false, message: (error as { data?: { message?: string } }).data?.message }
    }
  }

  return { findLateSavings, registerLateContribution }
}
