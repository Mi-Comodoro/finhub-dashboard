import { ACCESS_TOKEN } from '~/common/constants'
import type { EmergencyWithdrawalResult } from '~/composables/api/useAnalyticsApi'

import { validateError } from '../../../utils/auth.error'

export default defineEventHandler(async event => {
  const config = useRuntimeConfig()
  const token = getCookie(event, ACCESS_TOKEN)

  if (!token) {
    throw createError({ statusCode: 401, message: 'No autenticado' })
  }

  const body = await readBody(event)

  const { success, data } = await $fetch<{ success: boolean; data: EmergencyWithdrawalResult }>(
    `${config.public.apiBase}/analytics/recovery-plan/emergency-fund/withdraw`,
    {
      method: 'POST',
      body,
      headers: { authorization: `Bearer ${token}` },
      onResponseError: ({ response }) => {
        validateError(event, response.status, (response._data as { message?: string })?.message)
      }
    }
  )

  return { success, result: data }
})
