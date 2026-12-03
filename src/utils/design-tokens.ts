/**
 * Colores de relleno para gráficos. Son tonos 600 para llegar a 3:1 sobre blanco.
 * Deben coincidir con los `--color-*` de `assets/css/tokens.css`.
 * Para texto, usar los `--text-*` del mismo archivo, nunca estos valores.
 */
export const CHART_COLORS = {
  needs: '#3b82f6',
  wants: '#7c3aed',
  savings: '#d97706',
  planned: '#94a3b8',
  income: '#0d9488',
  expense: '#dc2626',
  free: '#0284c7',
  secondary: '#4f46e5',
  health: {
    good: '#16a34a',
    warning: '#d97706',
    danger: '#dc2626'
  }
}

export const SEMANTIC_CLASSES = {
  text: {
    primary: 'text-neutral-900',
    secondary: 'text-neutral-700',
    muted: 'text-neutral-600'
  },
  bg: {
    primary: 'bg-white',
    secondary: 'bg-neutral-50',
    accent: 'bg-primary-50'
  }
}
