import { FREE_BALANCE_THRESHOLDS } from '@/utils/free-balance'

const pct = (value: number) => `${Math.round(value * 100)} %`

/**
 * Explicaciones de una frase para los indicadores del dashboard, pensadas para quien
 * no conoce de finanzas. Los porcentajes de «Disponible» salen de FREE_BALANCE_THRESHOLDS.
 */
export const INDICATOR_HINTS = {
  income:
    'El dinero que has recibido este mes. Si el mes aún no empieza, es lo que planeas recibir.',
  suggestedSavings:
    'Lo que te conviene apartar este mes según el porcentaje de ahorro de tu presupuesto. Ahorrar primero hace más fácil cumplir tus metas.',
  available: `El dinero que tienes ahora: lo que has recibido este mes menos lo que ya gastaste y ahorraste. «Comprometido» es lo que ya planeaste pagar o ahorrar y todavía no sale. Si lo disponible es menos del ${pct(FREE_BALANCE_THRESHOLDS.comfortable)} de tu ingreso lo marcamos en ámbar, y si es menos del ${pct(FREE_BALANCE_THRESHOLDS.tight)}, en rojo.`,
  healthScore:
    'Un número de 0 a 100 que resume cómo vas con tu plan este mes. Mezcla cuatro aspectos: flujo de caja, ahorro y metas, control de gastos y deudas. Entre más alto, mejor.',
  savings:
    'Planificado es lo que decidiste ahorrar este mes. Sugerido es lo que recomienda tu presupuesto según tu ingreso. Real es lo que ya apartaste.'
} as const
