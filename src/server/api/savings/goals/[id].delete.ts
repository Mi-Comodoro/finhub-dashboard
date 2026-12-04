import { ACCESS_TOKEN } from '~/common/constants'

import { validateError } from '../../utils/auth.error'

export default defineEventHandler(async event => {
  const config = useRuntimeConfig()
  const token = getCookie(event, ACCESS_TOKEN)
  const id = getRouterParam(event, 'id')

  if (!id) throw createError({ statusCode: 400, message: 'id requerido' })
  if (!token) throw createError({ statusCode: 401, message: 'No autenticado' })

  const { success } = await $fetch<{ success: boolean }>(`${config.public.apiBase}/goals/${id}`, {
    method: 'DELETE',
    headers: { authorization: `Bearer ${token}` },
    onResponseError: ({ response }) =>
      validateError(
        event,
        response.status,
        (response._data as { message?: string | string[] } | null)?.message
      )
  })
  return { success }
})
