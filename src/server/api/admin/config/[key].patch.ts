import { ACCESS_TOKEN } from '~/common/constants'

import { validateConfigError } from '../../utils/config-error'

export default defineEventHandler(async event => {
  const config = useRuntimeConfig()
  const token = getCookie(event, ACCESS_TOKEN)
  const key = getRouterParam(event, 'key')
  const body = await readBody(event)

  if (!token) {
    throw createError({ statusCode: 401, message: 'No autenticado' })
  }

  if (!key) {
    throw createError({ statusCode: 400, message: 'Clave de configuración requerida' })
  }

  const { success, data } = await $fetch<{ success: boolean; data: unknown }>(
    `${config.public.apiBase}/admin/config/${encodeURIComponent(key)}`,
    {
      method: 'PATCH',
      headers: { authorization: `Bearer ${token}` },
      body,
      onResponseError: ({ response }) => {
        const message = (response._data as { message?: string } | null)?.message
        validateConfigError(event, response.status, message)
      }
    }
  )

  return { success, result: data }
})
