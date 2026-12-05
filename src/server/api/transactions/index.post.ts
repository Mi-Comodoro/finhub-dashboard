import { ACCESS_TOKEN } from '~/common/constants'

import { backendErrorData, translateBackendMessage, validateError } from '../utils/auth.error'

export default defineEventHandler(async event => {
  const config = useRuntimeConfig()
  const token = getCookie(event, ACCESS_TOKEN)
  const body = await readBody(event)

  if (!token) throw createError({ statusCode: 401, message: 'No autenticado' })

  const { success, data } = await $fetch<{ success: boolean; data: unknown }>(
    `${config.public.apiBase}/transactions`,
    {
      method: 'POST',
      headers: { authorization: `Bearer ${token}` },
      body,
      onResponseError: ({ response }) => {
        if (response.status === 400 || response.status === 422) {
          const raw = response._data
          const msg = Array.isArray(raw?.message)
            ? raw.message.join(', ')
            : (raw?.message ?? 'Datos inválidos')
          throw createError({
            statusCode: response.status,
            message: translateBackendMessage(msg) ?? msg,
            data: backendErrorData(raw?.message)
          })
        }
        validateError(
          event,
          response.status,
          (response._data as { message?: string | string[] } | null)?.message
        )
      }
    }
  )

  return { success, result: data }
})
