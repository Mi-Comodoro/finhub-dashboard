import type { TooltipComponentOption } from 'echarts'

type TooltipFormatter = Exclude<NonNullable<TooltipComponentOption['formatter']>, string>

/**
 * ECharts entrega los parámetros del tooltip con un tipo genérico; cada gráfica sabe qué forma
 * tienen los suyos. Este helper deja declararlos en la gráfica sin pelear con los tipos de la librería.
 */
export const tooltipFormatter =
  <T>(format: (params: T) => string): TooltipFormatter =>
  params =>
    format(params as T)
