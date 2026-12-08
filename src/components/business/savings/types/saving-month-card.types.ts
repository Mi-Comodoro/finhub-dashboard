export interface SavingMonthCardProps {
  budgetId: string
  currency: string
  /** Cambia cuando se aporta o se separa ahorro: vuelve a consultar */
  refreshKey: number
}
