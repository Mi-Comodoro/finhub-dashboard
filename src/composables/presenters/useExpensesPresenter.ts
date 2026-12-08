import type { ExpensesByCategoryResponse } from '@/types/analytics.types'
import { CHART_COLORS } from '@/utils/design-tokens'

export interface ChartDataItem {
  name: string
  value: number
  itemStyle: { color: string }
}

export interface BreakdownChartItem extends ChartDataItem {
  percentage: number
}

export interface BreakdownRow {
  key: string
  level: 'bucket' | 'category' | 'subcategory' | 'uncategorized'
  name: string
  total: number
  percentage: number
  count: number
  color: string
}

interface ExpenseInput {
  amount: number
  categoryType?: string
  category?: { id: string; name: string }
}

const BUCKET_LABELS: Record<string, string> = {
  needs: 'Necesidades',
  wants: 'Gustos',
  other: 'Sin clasificar'
}

const BUCKET_COLORS: Record<string, string> = {
  needs: CHART_COLORS.needs,
  wants: CHART_COLORS.wants,
  other: CHART_COLORS.planned
}

const CATEGORY_PALETTE = [
  '#ef4444',
  '#f97316',
  '#eab308',
  '#22c55e',
  '#06b6d4',
  '#3b82f6',
  '#ec4899',
  '#64748b',
  '#84cc16',
  '#14b8a6'
]

export function useExpensesPresenter() {
  const getBucketLabel = (type: string): string => BUCKET_LABELS[type] ?? type

  const getBucketColor = (type: string): string => BUCKET_COLORS[type] ?? CHART_COLORS.planned

  const getCategoryColor = (index: number): string =>
    CATEGORY_PALETTE[index % CATEGORY_PALETTE.length]!

  const groupByCategory = (expenses: ExpenseInput[]): ChartDataItem[] => {
    const grouped: Record<string, number> = {}
    for (const t of expenses) {
      const key = t.category?.name ?? 'Sin categoría'
      grouped[key] = (grouped[key] ?? 0) + Number(t.amount)
    }
    return Object.entries(grouped)
      .sort((a, b) => b[1] - a[1])
      .map(([name, total], index) => ({
        name,
        value: total,
        itemStyle: { color: CATEGORY_PALETTE[index % CATEGORY_PALETTE.length]! }
      }))
  }

  const UNCATEGORIZED_LABEL = 'Sin categoría'

  /** Colores estables por categoría: se asignan por orden de monto entre todos los tipos */
  const categoryColors = (breakdown: ExpensesByCategoryResponse) => {
    const colors = new Map<string, string>()
    breakdown.buckets
      .flatMap(b => b.categories)
      .sort((a, b) => b.total - a.total)
      .forEach((c, i) => colors.set(c.categoryId, getCategoryColor(i)))
    return colors
  }

  /** Datos del gráfico: tipos o categorías, con total y porcentaje ya calculados por el servidor */
  const buildBreakdownChartItems = (
    breakdown: ExpensesByCategoryResponse,
    level: 'bucket' | 'category'
  ): BreakdownChartItem[] => {
    const items: BreakdownChartItem[] =
      level === 'bucket'
        ? breakdown.buckets.map(b => ({
            name: getBucketLabel(b.bucket),
            value: b.total,
            percentage: b.percentage,
            itemStyle: { color: getBucketColor(b.bucket) }
          }))
        : (() => {
            const colors = categoryColors(breakdown)
            return breakdown.buckets
              .flatMap(b => b.categories)
              .sort((a, b) => b.total - a.total)
              .map(c => ({
                name: c.name,
                value: c.total,
                percentage: c.percentage,
                itemStyle: { color: colors.get(c.categoryId)! }
              }))
          })()

    if (breakdown.uncategorized) {
      items.push({
        name: UNCATEGORIZED_LABEL,
        value: breakdown.uncategorized.total,
        percentage: breakdown.uncategorized.percentage,
        itemStyle: { color: CHART_COLORS.planned }
      })
    }
    return items
  }

  /** Filas de la tabla: tipo > categoría > subcategoría y, aparte, los gastos sin categoría */
  const buildBreakdownRows = (breakdown: ExpensesByCategoryResponse): BreakdownRow[] => {
    const colors = categoryColors(breakdown)
    const rows: BreakdownRow[] = []
    for (const bucket of breakdown.buckets) {
      rows.push({
        key: `b-${bucket.bucket}`,
        level: 'bucket',
        name: getBucketLabel(bucket.bucket),
        total: bucket.total,
        percentage: bucket.percentage,
        count: bucket.count,
        color: getBucketColor(bucket.bucket)
      })
      for (const category of bucket.categories) {
        const color = colors.get(category.categoryId)!
        rows.push({
          key: `c-${bucket.bucket}-${category.categoryId}`,
          level: 'category',
          name: category.name,
          total: category.total,
          percentage: category.percentage,
          count: category.count,
          color
        })
        for (const sub of category.subcategories) {
          rows.push({
            key: `s-${bucket.bucket}-${category.categoryId}-${sub.categoryId}`,
            level: 'subcategory',
            name: sub.name,
            total: sub.total,
            percentage: sub.percentage,
            count: sub.count,
            color
          })
        }
      }
    }
    if (breakdown.uncategorized) {
      rows.push({
        key: 'uncategorized',
        level: 'uncategorized',
        name: UNCATEGORIZED_LABEL,
        ...breakdown.uncategorized,
        color: CHART_COLORS.planned
      })
    }
    return rows
  }

  return {
    buildBreakdownChartItems,
    buildBreakdownRows,
    getBucketLabel,
    getBucketColor,
    groupByCategory,
    getCategoryColor
  }
}
