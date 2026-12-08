import type { TransactionType } from '../api'
import type { StoreError } from './common.domain'

export interface TransactionSummary {
  id: string
  amount: number
  type: TransactionType
  source: string
  transactionDate: string
  category?: { id: string; name: string; type?: string }
  accountId?: string
  account?: { id: string; name: string }
  fromAccountId?: string
  fromAccount?: { id: string; name: string }
  toAccountId?: string
  toAccount?: { id: string; name: string }
  plannedIncomeId?: string
  /** Aporte tardío: presupuesto cerrado cuyo ahorro separado se aporta; no cuenta en este Disponible */
  carriedFromBudgetId?: string
  plannedExpenseId?: string
  description?: string
  createdAt?: string
  updatedAt?: string
}

export interface TransactionFilters {
  type?: TransactionType
  categoryId?: string
  dateFrom?: string
  dateTo?: string
  page?: number
  limit?: number
}

export interface TransactionPagination {
  total: number
  page: number
  limit: number
  totalPages: number
}

export interface TransactionTotals {
  income: number
  /** Parte de `income` que viene de ingresos esperados (transacción con plannedIncomeId). */
  receivedFromPlanned: number
  /** Parte de `income` sin ingreso esperado asociado (ingreso adicional). */
  additionalIncome: number
  expense: number
  /** Aportes a metas; no incluye el rendimiento. */
  savings: number
  /** Rendimiento de las metas: crece dentro de la meta y no resta del Disponible. */
  interest: number
  /** Ahorro separado al recibir y aún sin aportar (planes pendientes); ya no está en el Disponible. */
  reserved: number
  carriedIn: number
  carriedOut: number
  countIncome: number
  countExpense: number
  countSavings: number
  countInterest: number
}

export interface TransactionState {
  items: TransactionSummary[] | null
  budgetId: string
  filters: TransactionFilters
  pagination: TransactionPagination | null
  totals: TransactionTotals | null
  isLoading: boolean
  error: StoreError | null
}
