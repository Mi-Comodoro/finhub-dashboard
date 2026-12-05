import type { FetchError } from 'ofetch'
import { defineStore } from 'pinia'

import { useSavingsApi } from '@/composables/api/useSavingsApi'
import { isBudgetNotActiveError } from '@/utils/budget-not-active'
import type { PlannedSavingState, PlannedSavingSummary } from '~/types/domain'

export const usePlannedSavingStore = defineStore('plannedSaving', {
  state: (): PlannedSavingState => ({
    items: null,
    budgetId: '',
    isLoading: false,
    error: null
  }),

  getters: {
    pendingItems: state => state.items?.filter(item => item.status === 'pending') ?? [],
    completedItems: state => state.items?.filter(item => item.status === 'completed') ?? [],
    totalSavingGenerated(state): number {
      if (!state.items) return 0
      return state.items
        .filter(i => i.status === 'completed')
        .reduce((acc, i) => acc + Number(i.amount ?? 0), 0)
    },

    totalSavingPending(state): number {
      if (!state.items) return 0
      return state.items
        .filter(i => i.status === 'pending')
        .reduce((acc, i) => acc + Number(i.amount ?? 0), 0)
    },

    // Sum of all planned savings excluding skipped (pending + completed)
    totalSavingTarget(state): number {
      if (!state.items) return 0
      return state.items
        .filter(i => i.status !== 'skipped')
        .reduce((acc, i) => acc + Number(i.amount ?? 0), 0)
    },

    // Sum of savings generated from planned income only (excludes spontaneous)
    totalSavingFromPlan(state): number {
      if (!state.items) return 0
      return state.items
        .filter(i => i.status !== 'skipped' && i.plannedIncomeId)
        .reduce((acc, i) => acc + Number(i.amount ?? 0), 0)
    }
  },

  actions: {
    setLoading(loading: boolean) {
      this.isLoading = loading
    },

    setItems(items: PlannedSavingSummary[]) {
      this.items = items
      this.error = null
    },

    setBudgetId(budgetId: string) {
      this.budgetId = budgetId
    },

    async fetchByBudget(budgetId: string) {
      const { getPlannedSavingsByBudget } = useSavingsApi()
      try {
        this.setLoading(true)

        const { success, result } = await getPlannedSavingsByBudget(budgetId)

        if (success && result) {
          this.setItems(result)
          this.setBudgetId(budgetId)
        }

        return { success, result }
      } catch (err) {
        this.handleError(err as FetchError)

        return { success: false, result: null }
      } finally {
        this.setLoading(false)
      }
    },

    async markAsCompleted(itemId: string) {
      const { updatePlannedSaving } = useSavingsApi()
      try {
        this.setLoading(true)

        const { success, result } = await updatePlannedSaving(itemId)

        if (success && result) {
          await this.fetchByBudget(this.budgetId)
        }

        return { success, result, budgetNotActive: false }
      } catch (err) {
        this.handleError(err as FetchError)

        return { success: false, result: null, budgetNotActive: isBudgetNotActiveError(err) }
      } finally {
        this.setLoading(false)
      }
    },

    async assignGoal(itemId: string, savingGoalId: string) {
      const { assignGoalToPlannedSaving } = useSavingsApi()
      try {
        this.setLoading(true)

        const { success } = await assignGoalToPlannedSaving(itemId, savingGoalId)

        if (success) {
          await this.fetchByBudget(this.budgetId)
        }

        return { success }
      } catch (err) {
        this.handleError(err as FetchError)

        return { success: false }
      } finally {
        this.setLoading(false)
      }
    },

    handleError(error: FetchError) {
      if (error.status === 401) {
        this.error = {
          status: error.status,
          title: 'Tu sesión ha expirado.',
          message:
            'Por seguridad, tu sesión ha caducado debido a la inactividad. Por favor, inicia sesión nuevamente para continuar.'
        }
      } else {
        this.error = {
          title: '¡Ups! Algo no salió como esperábamos',
          message:
            'Lo sentimos, no pudimos completar esta acción. Si el problema persiste, contacta con nuestro equipo de soporte.'
        }
      }
    }
  }
})
