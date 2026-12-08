import type { PlanData } from '~/types/api'

export const usePlansStore = defineStore('plans', {
  state: () => ({
    plans: [] as PlanData[],
    publicPlans: [] as PlanData[],
    isLoading: false,
    error: null as string | null
  }),

  getters: {},

  actions: {
    setPlans(plans: PlanData[]) {
      this.plans = plans
    },

    setPublicPlans(plans: PlanData[]) {
      this.publicPlans = plans
    },

    addPlan(plan: PlanData) {
      this.plans.push(plan)
    },

    updatePlanData(id: string, data: Partial<PlanData>) {
      const i = this.plans.findIndex(p => p.id === id)
      const current = this.plans[i]
      if (current) this.plans[i] = { ...current, ...data }
    },

    removePlan(id: string) {
      this.plans = this.plans.filter(p => p.id !== id)
    },

    setLoading(v: boolean) {
      this.isLoading = v
    },

    setError(e: string | null) {
      this.error = e
    }
  }
})
