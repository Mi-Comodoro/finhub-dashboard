import { ACCESS_TOKEN } from '~/common/constants'

import { validateError } from '../../utils/auth.error'

// Reenvía el CSV del backend tal cual (con su BOM) y pasa el motivo del backend si falla
export default defineEventHandler(async event => {
  const config = useRuntimeConfig()
  const token = getCookie(event, ACCESS_TOKEN)
  const { search, role, status } = getQuery(event)

  if (!token) {
    throw createError({ statusCode: 401, message: 'No autenticado' })
  }

  const query: Record<string, string> = {}
  if (search) query.search = String(search)
  if (role) query.role = String(role)
  if (status) query.status = String(status)

  const response = await $fetch.raw<ArrayBuffer>(`${config.public.apiBase}/admin/export/users`, {
    headers: { authorization: `Bearer ${token}` },
    query,
    responseType: 'arrayBuffer',
    onResponseError: ({ response: res }) => {
      const message = (res._data as { message?: string } | null)?.message
      validateError(event, res.status, message)
    }
  })

  setResponseHeaders(event, {
    'Content-Type': 'text/csv; charset=utf-8',
    'Content-Disposition':
      response.headers.get('content-disposition') ?? 'attachment; filename="usuarios.csv"',
    'Cache-Control': 'no-store'
  })

  return Buffer.from(response._data as ArrayBuffer)
})
