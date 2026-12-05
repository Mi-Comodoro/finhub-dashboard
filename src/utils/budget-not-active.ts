import { BUDGET_NOT_ACTIVE_CODE } from '~/common/constants'

// The BFF answers 400 with `data.code` when the server says "Budget is not active"
export const isBudgetNotActiveError = (error: unknown): boolean => {
  const body = (error as { data?: { data?: { code?: string } } } | null)?.data
  return body?.data?.code === BUDGET_NOT_ACTIVE_CODE
}
