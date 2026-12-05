import type { Currency } from '@/utils/currency'

export type SplitProgressBarProps = {
  /** Lo esperado del período (100 % de la barra mientras no se supere) */
  expected: number
  /** Parte recibida que corresponde a ingresos esperados */
  receivedFromPlanned: number
  /** Parte recibida sin ingreso esperado asociado (adicional) */
  additional: number
  currency?: Currency
}
