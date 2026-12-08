import { ACCESS_TOKEN } from '~/common/constants'

import { validateError } from '../utils/auth.error'

export default defineEventHandler(async event => {
  const config = useRuntimeConfig()
  const token = getCookie(event, ACCESS_TOKEN)
  const body = await readBody(event)

  if (!token) {
    throw createError({ statusCode: 401, message: 'No autenticado' })
  }

  // El servidor ya responde con la forma que espera el cliente: se devuelve tal cual
  const result = await $fetch<Record<string, unknown>>(
    `${config.public.apiBase}/settings/budget-defaults`,
    {
      method: 'PATCH',
      body,
      headers: { authorization: `Bearer ${token}` },
      onResponseError: ({ response }) => validateError(event, response.status)
    }
  )

  return result
})
