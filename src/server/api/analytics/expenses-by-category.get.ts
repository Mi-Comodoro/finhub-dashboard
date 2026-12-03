import type { ExpensesByCategoryResponse } from '@/types/analytics.types'
import { ACCESS_TOKEN } from '~/common/constants'

import { validateError } from '../utils/auth.error'

export default defineEventHandler(async event => {
  const config = useRuntimeConfig()
  const token = getCookie(event, ACCESS_TOKEN)

  if (!token) throw createError({ statusCode: 401, message: 'No autenticado' })

  const { budgetId, year, month } = getQuery(event)
  if (!budgetId) throw createError({ statusCode: 400, message: 'budgetId es requerido' })

  const { success, data } = await $fetch<{ success: boolean; data: ExpensesByCategoryResponse }>(
    `${config.public.apiBase}/analytics/expenses-by-category`,
    {
      headers: { authorization: `Bearer ${token}` },
      query: { budgetId, year, month },
      onResponseError: ({ response }) =>
        validateError(event, response.status, (response._data as { message?: string })?.message)
    }
  )

  return { success, result: data }
})
