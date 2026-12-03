import { defineStore } from 'pinia'

import type { ExpensesByCategoryResponse } from '@/types/analytics.types'

interface AnalyticsExpensesState {
  breakdown: ExpensesByCategoryResponse | null
  error: string | null
}

export const useAnalyticsExpensesStore = defineStore('analyticsExpenses', {
  state: (): AnalyticsExpensesState => ({
    breakdown: null,
    error: null
  }),

  actions: {
    setBreakdown(breakdown: ExpensesByCategoryResponse | null) {
      this.breakdown = breakdown
      this.error = null
    },

    setError(error: string | null) {
      this.error = error
    }
  }
})
