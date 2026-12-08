export interface LateSavingsProps {
  savings: ReadonlyArray<{ id: string; amount: number; month: string; year: number }>
  currency: string
}
