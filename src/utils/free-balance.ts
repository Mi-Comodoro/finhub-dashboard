/**
 * Estado del «Disponible» según qué parte del ingreso queda disponible.
 * Función pura: la interfaz decide cómo pintarlo con los tokens `--free-*` de tokens.css.
 */

export type FreeBalanceLevel = 'comfortable' | 'tight' | 'critical' | 'overspent' | 'unknown'

/** Fracción del ingreso. Ajustar aquí mueve los umbrales en toda la app. */
export const FREE_BALANCE_THRESHOLDS = {
  comfortable: 0.25,
  tight: 0.1
} as const

export interface FreeBalanceStatus {
  level: FreeBalanceLevel
  label: string
  hint: string
  /** Nombre del ícono de Material Symbols; el color nunca es la única señal */
  icon: string
}

const STATUS: Record<FreeBalanceLevel, Omit<FreeBalanceStatus, 'level'>> = {
  comfortable: {
    label: 'Margen sano',
    hint: 'Te queda una buena parte de tu ingreso disponible.',
    icon: 'check_circle'
  },
  tight: {
    label: 'Margen ajustado',
    hint: 'Revisa tus próximos gastos antes de comprometer más.',
    icon: 'warning'
  },
  critical: {
    label: 'Casi sin margen',
    hint: 'Te queda muy poco disponible este mes.',
    icon: 'error'
  },
  overspent: {
    label: 'Por encima de tu ingreso',
    hint: 'Lo que has gastado y ahorrado supera lo que recibiste este mes. Revisa tus próximos gastos.',
    icon: 'error'
  },
  unknown: {
    label: 'Sin ingreso para comparar',
    hint: 'Registra un ingreso para ver tu margen.',
    icon: 'info'
  }
}

export function getFreeBalanceStatus(available: number, income: number): FreeBalanceStatus {
  const level = getFreeBalanceLevel(available, income)
  return { level, ...STATUS[level] }
}

export function getFreeBalanceLevel(available: number, income: number): FreeBalanceLevel {
  if (!Number.isFinite(available) || !Number.isFinite(income) || income <= 0) return 'unknown'
  if (available < 0) return 'overspent'
  const ratio = available / income
  if (ratio >= FREE_BALANCE_THRESHOLDS.comfortable) return 'comfortable'
  if (ratio >= FREE_BALANCE_THRESHOLDS.tight) return 'tight'
  return 'critical'
}
