import type {
  DebtProjectionResponse,
  ExpensesByCategoryResponse,
  NetPositionResponse
} from '@/types/analytics.types'

export interface HealthScorePillar {
  score: number
  max: number
  label: string
  rate?: number
  excessPct?: number
  dti?: number
}

export interface FinancialHealthScoreResponse {
  score: {
    total: number
    label: string
    pillars: {
      cashFlow: HealthScorePillar
      savings: HealthScorePillar
      expenses: HealthScorePillar
      debt: HealthScorePillar
    }
    insight: string
    weakestPillar: string
  }
  debtRatio: {
    ratio: number
    label: string
    badge: string
    /** Nivel de la carga; none sin deudas y unknown si faltan las cuotas */
    level: 'none' | 'unknown' | 'low' | 'manageable' | 'moderate' | 'high' | 'critical'
    totalDebt: number
    annualIncomeEstimate: number
    /** Cuotas mensuales de las deudas registradas */
    monthlyPayments: number
    /** Ingreso mensual promedio con el que se mide la carga */
    monthlyIncome: number
    /** Informativo: saldo total de deudas en % del ingreso anual. No puntúa */
    debtToAnnualIncome: number
    /** Falso si hay deuda pero ninguna cuota registrada: la carga no se puede calcular */
    paymentsRegistered: boolean
  }
  totalTransactions: number
  totals: {
    income: number
    expenses: number
    savings: number
  }
}

export interface SavingsTrendItem {
  id: string
  amount: number
  transactionDate: string
}

export interface CashFlowForecastResponse {
  months: Array<{
    month: string
    projectedIncome: number
    projectedExpenses: number
    projectedNet: number
  }>
  assumptions: {
    basedOnBudget: boolean
    incomeConstant: boolean
    expensesConstant: boolean
  }
}

export interface RecoveryPlanResponse {
  level: FinancialHealthScoreResponse['debtRatio']['level']
  /** Alto riesgo o crítico: se muestra el plan */
  eligible: boolean
  /** Solo crítico: habilitará pausar el ahorro y usar el fondo de emergencia */
  actionsEnabled: boolean
  budgetId: string | null
  /** El ahorro del presupuesto está pausado; la tarjeta se muestra aunque la carga ya no sea alta */
  savingsPaused: boolean
  savingsPausedAt: string | null
  monthlyIncome: number
  debtPayments: number
  essentialExpenses: number
  /** Gastos esenciales más cuotas de deuda */
  survivalMinimum: number
  /** Ingreso menos el mínimo; negativo es lo que falta */
  incomeAfterMinimum: number
  nonEssentialExpenses: number
  cuttableExpenses: { id: string; name: string; amount: number; dueDate: string | null }[]
  emergencyFund: {
    balance: number
    coverageMonths: number | null
    shortfallMonths: number | null
    /** Ya retirado del fondo este mes en este presupuesto */
    withdrawnThisMonth: number
    /** Lo máximo que se puede retirar ahora: 0 si no está habilitado o no hay faltante */
    maxWithdrawal: number
    goals: { id: string; name: string; balance: number; maxWithdrawal: number }[]
  }
}

export interface EmergencyWithdrawalResult {
  withdrawn: number
  /** Saldo de la meta después del retiro */
  balanceAfter: number
  /** Lo que todavía se puede retirar este mes */
  remainingThisMonth: number
}

export interface SavingsPauseResult {
  savingsPaused: boolean
  savingsPausedAt: string | null
  /** Ahorros pendientes que quedaron omitidos al pausar */
  skippedSavings: number
}

export function useAnalyticsApi() {
  // En SSR reenvia la cookie de sesion del request entrante (sin esto el BFF responde 401 al recargar)
  const requestFetch = import.meta.server ? useRequestFetch() : $fetch

  const getFinancialHealthScore = () =>
    requestFetch<{ success: boolean; result: FinancialHealthScoreResponse }>(
      '/api/analytics/financial-health-score'
    )

  const getRecoveryPlan = () =>
    requestFetch<{ success: boolean; result: RecoveryPlanResponse }>('/api/analytics/recovery-plan')

  const setSavingsPause = (budgetId: string, paused: boolean) =>
    $fetch<{ success: boolean; result: SavingsPauseResult }>(
      '/api/analytics/recovery-plan/savings-pause',
      { method: 'POST', body: { budgetId, paused } }
    )

  const withdrawFromEmergencyFund = (body: {
    budgetId: string
    goalId: string
    amount: number
    reason: string
  }) =>
    $fetch<{ success: boolean; result: EmergencyWithdrawalResult }>(
      '/api/analytics/recovery-plan/emergency-fund/withdraw',
      { method: 'POST', body }
    )

  const getSavingsTrend = (year: number) =>
    requestFetch<{ success: boolean; result: SavingsTrendItem[] }>(
      `/api/analytics/savings-trend?year=${year}`
    )

  const getCashFlowForecast = (year: number, month: number) =>
    requestFetch<{ success: boolean; result: CashFlowForecastResponse }>(
      `/api/analytics/cash-flow-forecast?year=${year}&month=${month}`
    )

  const getExpensesByCategory = (budgetId: string, year: number, month: number) =>
    $fetch<{ success: boolean; result: ExpensesByCategoryResponse }>(
      '/api/analytics/expenses-by-category',
      { query: { budgetId, year, month } }
    )

  const getNetPosition = () =>
    requestFetch<{ success: boolean; result: NetPositionResponse }>('/api/analytics/net-position')

  const getDebtProjection = () =>
    requestFetch<{ success: boolean; result: DebtProjectionResponse }>(
      '/api/analytics/debt-projection'
    )

  return {
    getFinancialHealthScore,
    getRecoveryPlan,
    setSavingsPause,
    withdrawFromEmergencyFund,
    getSavingsTrend,
    getCashFlowForecast,
    getExpensesByCategory,
    getNetPosition,
    getDebtProjection
  }
}
