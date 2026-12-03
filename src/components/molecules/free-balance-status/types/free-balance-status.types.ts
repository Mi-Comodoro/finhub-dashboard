import type { FreeBalanceLevel } from '@/utils/free-balance'

export interface FreeBalanceStatusProps {
  level: FreeBalanceLevel
  label: string
  /** Nombre del ícono de Material Symbols */
  icon: string
  /** Frase corta que explica el estado a quien no conoce de finanzas */
  hint?: string
}
