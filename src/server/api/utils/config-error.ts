import type { H3Event } from 'h3'

import { validateError } from './auth.error'

// La configuración responde 409 (clave duplicada, variable protegida): se conserva el estado
export const validateConfigError = (event: H3Event, status: number, message?: string): never => {
  if (status === 409) {
    throw createError({ statusCode: 409, message: message ?? 'La operación entra en conflicto' })
  }
  return validateError(event, status, message)
}
