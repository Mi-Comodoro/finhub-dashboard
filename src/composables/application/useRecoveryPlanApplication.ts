import type { FetchError } from 'ofetch'

import { useAnalyticsApi } from '@/composables/api/useAnalyticsApi'
import { useAnalyticsApplication } from '@/composables/application/useAnalyticsApplication'

export function useRecoveryPlanApplication() {
  const analyticsApi = useAnalyticsApi()
  const { refreshHealthScore } = useAnalyticsApplication()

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

  /** Pausa o reactiva el ahorro del presupuesto; devuelve el motivo si el servidor lo rechaza */
  const setSavingsPaused = async (budgetId: string, paused: boolean) => {
    try {
      const { result } = await analyticsApi.setSavingsPause(budgetId, paused)
      await Promise.all([refreshRecoveryPlan(), refreshHealthScore()])
      return { success: true as const, skippedSavings: result.skippedSavings }
    } catch (err) {
      const message = (err as FetchError).data?.message ?? (err as FetchError).statusMessage
      return { success: false as const, message: message as string | undefined }
    }
  }

  /** Usa el fondo de emergencia; devuelve el motivo si el servidor lo rechaza */
  const withdrawFromEmergencyFund = async (body: {
    budgetId: string
    goalId: string
    amount: number
    reason: string
  }) => {
    try {
      const { result } = await analyticsApi.withdrawFromEmergencyFund(body)
      await Promise.all([refreshRecoveryPlan(), refreshHealthScore()])
      return { success: true as const, result }
    } catch (err) {
      const message = (err as FetchError).data?.message ?? (err as FetchError).statusMessage
      return { success: false as const, message: message as string | undefined }
    }
  }

  return {
    recoveryPlan,
    recoveryPlanPending,
    refreshRecoveryPlan,
    setSavingsPaused,
    withdrawFromEmergencyFund
  }
}
