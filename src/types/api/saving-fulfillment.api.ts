export type SavingFulfillmentState = 'on_time' | 'late' | 'pending' | 'skipped'

export interface SavingFulfillment {
  summary: {
    separated: number
    onTime: number
    late: number
    pending: number
    percentOnTime: number | null
  }
  savings: Array<{
    id: string
    amount: number
    completedAt?: string | null
    fulfillment: SavingFulfillmentState
    savingGoal?: { name: string }
  }>
}
