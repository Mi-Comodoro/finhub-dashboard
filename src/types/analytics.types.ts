export interface NetPositionResponse {
  totalAssets: number
  totalDebts: number
  totalReceivable: number
  netPosition: number
  debtToIncomeRatio: number
  summary: {
    accountsPayable: { total: number; monthlyCommitment: number; overdueCount: number }
    accountsReceivable: { total: number; expectedThisMonth: number; overdueCount: number }
  }
}

export interface DebtProjectionResponse {
  simplified?: boolean
  hasPaymentHistory: boolean
  projection: Array<{
    month: string
    projectedBalance: number
    minimumPayments: number
  }>
}

export type ExpenseBucketKey = 'needs' | 'wants' | 'other'

export interface ExpenseBreakdownNode {
  categoryId: string
  name: string
  total: number
  percentage: number
  count: number
}

export interface ExpenseBreakdownCategory extends ExpenseBreakdownNode {
  subcategories: ExpenseBreakdownNode[]
}

export interface ExpenseBreakdownBucket {
  bucket: ExpenseBucketKey
  total: number
  percentage: number
  count: number
  categories: ExpenseBreakdownCategory[]
}

/** Gastos reales del presupuesto (sin anulados) agrupados por tipo, categoría y subcategoría */
export interface ExpensesByCategoryResponse {
  budgetId: string
  year: number | null
  month: number | null
  total: number
  count: number
  buckets: ExpenseBreakdownBucket[]
  uncategorized: { total: number; percentage: number; count: number } | null
}
