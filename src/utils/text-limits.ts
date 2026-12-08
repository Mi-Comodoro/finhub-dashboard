/** Máximo de caracteres por tipo de texto, para que las tarjetas y los títulos no crezcan por un texto largo */
export const TEXT_LIMITS = {
  /** Nombres de metas, presupuestos, cuentas, facturas, grupos, categorías, deudas y gastos */
  name: 40,
  /** Notas y descripciones */
  notes: 200
} as const
