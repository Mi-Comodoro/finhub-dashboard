/**
 * Temas de ECharts que siguen el modo claro/oscuro de la app.
 * Se inyectan una sola vez en `layouts/dashboard.vue` con `THEME_KEY` de vue-echarts,
 * así ninguna gráfica pinta texto oscuro sobre fondo oscuro.
 * Colores: slate-300 y slate-600 para texto (≥ 4.5:1 sobre sus superficies), slate-700 y slate-200 para rejillas.
 */

interface ChartPalette {
  text: string
  line: string
  grid: string
}

const buildTheme = ({ text, line, grid }: ChartPalette) => {
  const axis = {
    axisLine: { lineStyle: { color: line } },
    axisTick: { lineStyle: { color: line } },
    axisLabel: { color: text },
    nameTextStyle: { color: text },
    splitLine: { lineStyle: { color: grid } }
  }
  return {
    backgroundColor: 'transparent',
    textStyle: { color: text },
    title: { textStyle: { color: text }, subtextStyle: { color: text } },
    legend: { textStyle: { color: text } },
    categoryAxis: axis,
    valueAxis: axis,
    timeAxis: axis,
    logAxis: axis
  }
}

export const CHART_LIGHT_THEME = buildTheme({ text: '#475569', line: '#cbd5e1', grid: '#e2e8f0' })
export const CHART_DARK_THEME = buildTheme({ text: '#cbd5e1', line: '#475569', grid: '#334155' })
