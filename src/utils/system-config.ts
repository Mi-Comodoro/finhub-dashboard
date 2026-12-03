import type { SystemConfigType } from '~/types/domain'

// Mismas reglas que el servidor (system-config.types.ts): así el error sale antes de enviar
export const CONFIG_KEY_PATTERN = /^[a-z0-9_.-]{3,64}$/
export const CONFIG_KEY_ERROR =
  'La clave debe tener de 3 a 64 caracteres y solo puede usar minúsculas, números, guion bajo, punto y guion.'
export const CONFIG_VALUE_MAX_LENGTH = 4000
export const CONFIG_DESCRIPTION_MAX_LENGTH = 255

export const CONFIG_TYPE_LABELS: Record<SystemConfigType, string> = {
  string: 'Texto',
  number: 'Número',
  boolean: 'Booleano',
  json: 'JSON'
}

export const CONFIG_TYPE_OPTIONS = (
  Object.entries(CONFIG_TYPE_LABELS) as [SystemConfigType, string][]
).map(([value, label]) => ({ value, label }))

export const PROTECTED_CONFIG_REASON =
  'Variable del sistema: no se puede borrar ni cambiar su tipo, pero sí editar su valor.'

/** Devuelve true si el valor es válido para el tipo, o el motivo en español. */
export const validateConfigValue = (type: SystemConfigType, raw: string): true | string => {
  if (raw.length > CONFIG_VALUE_MAX_LENGTH) {
    return `El valor supera el máximo de ${CONFIG_VALUE_MAX_LENGTH} caracteres.`
  }
  const text = raw.trim()
  switch (type) {
    case 'string':
      return text.length > 0 ? true : 'El valor de texto no puede estar vacío.'
    case 'number':
      return /^-?\d+(\.\d+)?$/.test(text) && Number.isFinite(Number(text))
        ? true
        : 'El valor debe ser un número válido, por ejemplo 14 o 0.5.'
    case 'boolean':
      return text === 'true' || text === 'false' ? true : 'Elige verdadero o falso.'
    case 'json':
      if (!text) return 'El valor JSON no puede estar vacío.'
      try {
        JSON.parse(text)
        return true
      } catch (error) {
        const detail = error instanceof Error ? ` (${error.message})` : ''
        return `El valor no es un JSON válido${detail}.`
      }
  }
}

/** Texto para mostrar en el campo de edición: el JSON se indenta para leerlo mejor. */
export const toEditableValue = (type: SystemConfigType, stored: string): string => {
  if (type !== 'json') return stored
  try {
    return JSON.stringify(JSON.parse(stored), null, 2)
  } catch {
    return stored
  }
}

export const shortenConfigValue = (value: string | null, max = 60): string => {
  if (value === null) return '—'
  return value.length > max ? `${value.slice(0, max)}…` : value
}
