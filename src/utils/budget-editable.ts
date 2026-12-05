// Pure rules to know if a budget accepts changes (create/edit expenses, transactions, savings).
// Same rule as the server: the budget must be ACTIVE and its month/year must not be earlier than
// the current month (in the user's time zone).

export const BUDGET_HINT_CLOSED =
  'Presupuesto cerrado o vencido. Crea o renueva el del mes actual desde Presupuesto.'
export const BUDGET_HINT_PLANNED = 'Activa este presupuesto para poder registrar movimientos.'

export type BudgetBlockReason = 'planned' | 'closed'

export interface BudgetEditableInput {
  status?: string | null
  month?: string | null
  year?: number | null
}

const MONTH_NUMBER_BY_NAME: Record<string, number> = {
  enero: 1,
  febrero: 2,
  marzo: 3,
  abril: 4,
  mayo: 5,
  junio: 6,
  julio: 7,
  agosto: 8,
  septiembre: 9,
  octubre: 10,
  noviembre: 11,
  diciembre: 12
}

// Current year and month in the given IANA time zone; without a valid one, the browser's local time
const getCurrentYearMonth = (timezone?: string | null): { year: number; month: number } => {
  const now = new Date()
  try {
    if (timezone) {
      const parts = new Intl.DateTimeFormat('en-US', {
        timeZone: timezone,
        year: 'numeric',
        month: 'numeric'
      }).formatToParts(now)
      const year = Number(parts.find(p => p.type === 'year')?.value)
      const month = Number(parts.find(p => p.type === 'month')?.value)
      if (year && month) return { year, month }
    }
  } catch {
    // invalid time zone: falls back to the browser's local time
  }
  return { year: now.getFullYear(), month: now.getMonth() + 1 }
}

// A budget whose month/year is earlier than the current month
export const isBudgetMonthPast = (
  budget: BudgetEditableInput | null | undefined,
  timezone?: string | null
): boolean => {
  const month = MONTH_NUMBER_BY_NAME[(budget?.month ?? '').toLowerCase()]
  const year = budget?.year
  if (!month || !year) return false
  const current = getCurrentYearMonth(timezone)
  return year < current.year || (year === current.year && month < current.month)
}

// Month after the one of the source budget (December -> January of the next year). Duplicating
// always targets this month. Returns null when the source month is not recognized.
export const getNextBudgetMonth = (
  budget: BudgetEditableInput | null | undefined
): { month: number; year: number } | null => {
  const raw = (budget?.month ?? '').trim().toLowerCase()
  const month = MONTH_NUMBER_BY_NAME[raw] ?? Number(raw)
  const year = budget?.year
  if (!year || !Number.isInteger(month) || month < 1 || month > 12) return null
  return month === 12 ? { month: 1, year: year + 1 } : { month: month + 1, year }
}

export const isBudgetEditable = (
  budget: BudgetEditableInput | null | undefined,
  timezone?: string | null
): boolean => budget?.status === 'ACTIVE' && !isBudgetMonthPast(budget, timezone)

// 'planned' = not activated yet; 'closed' = closed, or active but from a past month (expired)
export const getBudgetBlockReason = (
  budget: BudgetEditableInput | null | undefined,
  timezone?: string | null
): BudgetBlockReason | null => {
  if (!budget || isBudgetEditable(budget, timezone)) return null
  return budget.status === 'PLANNED' ? 'planned' : 'closed'
}

export const getBudgetHint = (reason: BudgetBlockReason | null): string | undefined => {
  if (reason === 'planned') return BUDGET_HINT_PLANNED
  if (reason === 'closed') return BUDGET_HINT_CLOSED
  return undefined
}
