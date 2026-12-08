import { useSavingsApi } from '@/composables/api/useSavingsApi'

export function useSavingFulfillmentApplication() {
  const { getSavingFulfillment } = useSavingsApi()

  const loadFulfillment = async (budgetId: string) => {
    try {
      const { success, result } = await getSavingFulfillment(budgetId)
      return { success, result }
    } catch {
      return { success: false, result: undefined }
    }
  }

  return { loadFulfillment }
}
