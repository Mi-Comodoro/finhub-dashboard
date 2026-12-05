import type { H3Event } from 'h3'

import {
  ACCESS_TOKEN,
  ACCOUNT_TYPE,
  BUDGET_NOT_ACTIVE_CODE,
  TOKEN_EXPIRES_AT
} from '~/common/constants'

import { apiError } from './api-error'

export const loginError = (status: number): never => {
  switch (status) {
    case 400:
      throw apiError.badRequest('Solicitud invalida para autenticacion con Google')
    case 401:
      throw apiError.unauthorized('No fue posible validar la autenticacion con Google')
    case 403:
      throw apiError.forbidden('Credenciales deshabilitadas, contacte al Administrador')

    case 404:
      throw apiError.notFound('Credenciales inválidas')

    default:
      throw apiError.internal('Error al autenticar usuario')
  }
}

export const logoutError = (event: H3Event, status: number): never => {
  if (status === 401) {
    deleteCookie(event, ACCESS_TOKEN)
    deleteCookie(event, ACCOUNT_TYPE)
    deleteCookie(event, TOKEN_EXPIRES_AT)
    throw apiError.unauthorized('La sesión ha expirado')
  }

  switch (status) {
    case 401:
      throw apiError.forbidden('La session expiro antes de intentar cerrar session')

    default:
      throw apiError.internal('Error al cerrar session')
  }
}

// Backend messages are in English: translate the ones a user can act on
const NO_CURRENT_BUDGET_ES =
  'No tienes presupuesto para este mes. Crea o renueva el del mes actual desde Presupuesto.'

const BACKEND_BUDGET_NOT_ACTIVE = 'Budget is not active'

const BACKEND_MESSAGES_ES: Record<string, string> = {
  [BACKEND_BUDGET_NOT_ACTIVE]:
    'Este presupuesto no está activo: puede estar cerrado, vencido o sin activar. Revisa su estado en Presupuesto. Para activarlo, completa tus metas de ahorro y su distribución.',
  // TODO: confirm the exact text when the server rule (fix/presupuesto-editable-en-servidor) lands
  'Cannot activate a budget from a past month':
    'No puedes activar un presupuesto de un mes anterior. Crea o renueva el del mes actual desde Presupuesto.',
  'Budget already exists for the selected month and year':
    'Ya tienes un presupuesto para ese mes y año. Elige otro período o edita el que tienes en Presupuesto.',
  'No budget found for current month': NO_CURRENT_BUDGET_ES,
  'Finances not found for user':
    'No encontramos tus finanzas. Completa la configuración inicial e inténtalo de nuevo.',
  'Invalid month value': 'El mes no es válido.',
  'Month must be between 1 and 12': 'El mes debe estar entre 1 y 12.',
  'Invalid year value': 'El año no es válido.',
  'Source budget does not belong to the authenticated finances':
    'No encontramos el presupuesto de origen en tu cuenta.',
  'Planned income not found in this budget':
    'No encontramos ese ingreso planificado en este presupuesto.',
  'Invalid income amount': 'El monto del ingreso no es válido.',
  'Amount must be greater than 0': 'El monto debe ser mayor a 0.',
  'Source is required': 'El origen del ingreso es obligatorio.',
  'Budget not found': 'No encontramos el presupuesto.',
  'Planned Income not found': 'No encontramos el ingreso planificado.',
  'Planned income already received': 'Este ingreso ya se marcó como recibido.',
  'Account not found': 'No encontramos esa cuenta. Elige otra e inténtalo de nuevo.'
}

export const translateBackendMessage = (
  rawMessage?: string | string[] | null
): string | undefined => {
  // class-validator answers with an array of messages
  const message = Array.isArray(rawMessage) ? rawMessage.join('. ') : rawMessage
  if (!message) return undefined
  if (BACKEND_MESSAGES_ES[message]) return BACKEND_MESSAGES_ES[message]
  if (/^No budget found for \d+\/\d+$/.test(message)) return NO_CURRENT_BUDGET_ES
  if (/^Budget with ID: .+ not found$/.test(message)) return BACKEND_MESSAGES_ES['Budget not found']
  if (/should not be empty|must be a UUID|must be a number|must be a string/i.test(message)) {
    return 'Faltan datos obligatorios o son inválidos. Revisa el formulario e inténtalo de nuevo.'
  }
  return message
}

// Machine-readable reason for the client (it must not parse the Spanish text)
export const backendErrorData = (
  rawMessage?: string | string[] | null
): { code: string } | undefined =>
  (Array.isArray(rawMessage) ? rawMessage.join('. ') : rawMessage) === BACKEND_BUDGET_NOT_ACTIVE
    ? { code: BUDGET_NOT_ACTIVE_CODE }
    : undefined

export const validateError = (
  event: H3Event,
  status: number,
  rawMessage?: string | string[]
): never => {
  const backendMessage = translateBackendMessage(rawMessage)
  if (status === 401) {
    deleteCookie(event, ACCESS_TOKEN)
    deleteCookie(event, ACCOUNT_TYPE)
    deleteCookie(event, TOKEN_EXPIRES_AT)
    throw apiError.unauthorized('La sesión ha expirado')
  }

  switch (status) {
    case 400:
      throw apiError.badRequest(
        backendMessage ?? 'Solicitud inválida',
        backendErrorData(rawMessage)
      )
    case 422:
      throw apiError.badRequest(backendMessage ?? 'Datos inválidos')
    case 403:
      throw apiError.forbidden(backendMessage ?? 'No tienes permisos para esto')
    case 404:
      throw apiError.notFound(backendMessage ?? 'Recurso no encontrado')
    case 409:
      throw createError({
        statusCode: 409,
        message:
          backendMessage ??
          'Esta acción choca con datos que ya existen. Revisa e inténtalo de nuevo.'
      })
    default:
      throw apiError.internal(backendMessage ?? 'Error inesperado en el servidor')
  }
}
