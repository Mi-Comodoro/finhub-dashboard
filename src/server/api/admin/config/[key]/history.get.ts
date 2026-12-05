import { ACCESS_TOKEN } from '~/common/constants'

import { validateConfigError } from '../../../utils/config-error'

export default defineEventHandler(async event => {
  const config = useRuntimeConfig()
  const token = getCookie(event, ACCESS_TOKEN)
  const key = getRouterParam(event, 'key')
  const { page, limit } = getQuery(event)

  if (!token) {
    throw createError({ statusCode: 401, message: 'No autenticado' })
  }

  if (!key) {
    throw createError({ statusCode: 400, message: 'Clave de configuración requerida' })
  }

  const { success, data } = await $fetch<{ success: boolean; data: unknown }>(
    `${config.public.apiBase}/admin/config/${encodeURIComponent(key)}/history`,
    {
      headers: { authorization: `Bearer ${token}` },
      query: { page: page ? String(page) : undefined, limit: limit ? String(limit) : undefined },
      onResponseError: ({ response }) => {
        const message = (response._data as { message?: string } | null)?.message
        validateConfigError(event, response.status, message)
      }
    }
  )

  return { success, result: data }
})
