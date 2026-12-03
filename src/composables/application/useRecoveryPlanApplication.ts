import { useAnalyticsApi } from '@/composables/api/useAnalyticsApi'

export function useRecoveryPlanApplication() {
  const analyticsApi = useAnalyticsApi()

  // Sin SSR: depende de la sesión y solo aparece cuando la carga de deuda es alta
  const {
    data: recoveryPlan,
    pending: recoveryPlanPending,
    refresh: refreshRecoveryPlan
  } = useAsyncData(
    'recoveryPlan',
    async () => {
      const response = await analyticsApi.getRecoveryPlan()
      return response.result
    },
    { server: false }
  )

  return { recoveryPlan, recoveryPlanPending, refreshRecoveryPlan }
}
