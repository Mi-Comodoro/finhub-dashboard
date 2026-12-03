<script setup lang="ts">
  import { computed } from 'vue'

  import type { FinancialHealthGaugeProps } from './types/financial-health-gauge.types'

  const props = withDefaults(defineProps<FinancialHealthGaugeProps>(), {
    score: 0,
    level: 'critical',
    cashFlowScore: 0,
    savingsScore: 0,
    expenseScore: 0,
    debtScore: 10,
    hasDebtModule: false
  })

  const LEVEL_LABELS: Record<string, string> = {
    critical: 'Crítico',
    at_risk: 'En riesgo',
    regular: 'Regular',
    healthy: 'Saludable',
    optimal: 'Óptimo'
  }

  // SVG gauge constants
  const CX = 100
  const CY = 100
  const R = 80
  const STROKE_WIDTH = 16 // aumentado para mejor visibilidad

  const ARC_LENGTH = Math.PI * R

  const clampedScore = computed(() => Math.min(Math.max(props.score ?? 0, 0), 100))

  const filledDash = computed(() => (clampedScore.value / 100) * ARC_LENGTH)
  const emptyDash = computed(() => ARC_LENGTH - filledDash.value)

  const needleAngle = computed(() => -180 + (clampedScore.value / 100) * 180)

  const needleLength = 68 // más larga para acercarse al borde
  const needleX = computed(() => {
    const rad = (needleAngle.value * Math.PI) / 180
    return CX + needleLength * Math.cos(rad)
  })
  const needleY = computed(() => {
    const rad = (needleAngle.value * Math.PI) / 180
    return CY + needleLength * Math.sin(rad)
  })

  const scoreLabel = computed(() => LEVEL_LABELS[props.level ?? 'critical'] ?? 'Crítico')

  const scoreLevelClass = computed(() => {
    const level = props.level ?? 'critical'
    if (level === 'critical') return 'gauge__score-level--critical'
    if (level === 'at_risk') return 'gauge__score-level--warning'
    if (level === 'regular') return 'gauge__score-level--warning'
    if (level === 'optimal') return 'gauge__score-level--optimal'
    return 'gauge__score-level--healthy'
  })

  const pillars = computed(() => [
    {
      label: 'Flujo de caja',
      score: props.cashFlowScore ?? 0,
      max: 25,
      available: true
    },
    {
      label: 'Ahorro y metas',
      score: props.savingsScore ?? 0,
      max: 35,
      available: true
    },
    {
      label: 'Control de gastos',
      score: props.expenseScore ?? 0,
      max: 20,
      available: true
    },
    {
      label: 'Deudas',
      score: props.debtScore ?? 0,
      max: 20,
      available: props.hasDebtModule
    }
  ])

  function pillarBarClass(score: number, max: number): string {
    const pct = max > 0 ? (score / max) * 100 : 0
    if (pct >= 80) return 'gauge__pillar-bar--high'
    if (pct >= 40) return 'gauge__pillar-bar--medium'
    return 'gauge__pillar-bar--low'
  }
</script>

<template>
  <div class="gauge">
    <div class="gauge__inner">
      <!-- SVG Semicircular gauge -->
      <div class="gauge__svg-wrapper">
        <svg
          viewBox="0 0 200 125"
          class="gauge__svg"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="gaugeGradient" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stop-color="#dc2626" />
              <stop offset="50%" stop-color="#d97706" />
              <stop offset="100%" stop-color="#0d9488" />
            </linearGradient>
          </defs>

          <!-- Background track -->
          <path
            :d="`M ${CX - R},${CY} A ${R},${R} 0 0,1 ${CX + R},${CY}`"
            fill="none"
            class="gauge__track"
            :stroke-width="STROKE_WIDTH"
            stroke-linecap="round"
          />

          <!-- Filled arc -->
          <path
            :d="`M ${CX - R},${CY} A ${R},${R} 0 0,1 ${CX + R},${CY}`"
            fill="none"
            stroke="url(#gaugeGradient)"
            :stroke-width="STROKE_WIDTH"
            stroke-linecap="round"
            :stroke-dasharray="`${filledDash} ${emptyDash + 1}`"
          />

          <!-- Needle (más gruesa y larga) -->
          <line
            :x1="CX"
            :y1="CY"
            :x2="needleX"
            :y2="needleY"
            class="gauge__needle"
            stroke-width="3.5"
            stroke-linecap="round"
          />
          <circle :cx="CX" :cy="CY" r="5" class="gauge__needle-hub" />

          <!-- Score text más grande -->
          <text
            :x="CX"
            :y="CY - 12"
            text-anchor="middle"
            font-size="28"
            font-weight="800"
            class="gauge__score"
          >
            {{ clampedScore }}
          </text>

          <!-- Bottom labels (reubicados para que no queden fuera) -->
          <text x="22" y="120" text-anchor="middle" font-size="10" class="gauge__scale-label">
            Crítico
          </text>
          <text :x="CX" y="120" text-anchor="middle" font-size="10" class="gauge__scale-label">
            Regular
          </text>
          <text x="178" y="120" text-anchor="middle" font-size="10" class="gauge__scale-label">
            Óptimo
          </text>
        </svg>

        <!-- Level label below SVG -->
        <div class="gauge__score-label">
          <span class="gauge__score-level" :class="scoreLevelClass">
            {{ scoreLabel }}
          </span>
        </div>
      </div>

      <!-- Pillars breakdown table (mejor legibilidad) -->
      <div class="gauge__pillars">
        <div class="gauge__pillars-header">
          <span class="gauge__pillars-col gauge__pillars-col--label">Pilar</span>
          <span class="gauge__pillars-col gauge__pillars-col--score">Pts</span>
          <span class="gauge__pillars-col gauge__pillars-col--max">Máx</span>
        </div>
        <div v-for="pillar in pillars" :key="pillar.label" class="gauge__pillar">
          <div class="gauge__pillar-row">
            <span class="gauge__pillar-label">{{ pillar.label }}</span>
            <span v-if="pillar.available" class="gauge__pillar-score">{{ pillar.score }}</span>
            <span v-else class="gauge__pillar-pending">— planificado</span>
            <span class="gauge__pillar-max">{{ pillar.max }}</span>
          </div>
          <div v-if="pillar.available" class="gauge__pillar-track">
            <div
              class="gauge__pillar-bar"
              :class="pillarBarClass(pillar.score, pillar.max)"
              :style="{ width: `${Math.min((pillar.score / pillar.max) * 100, 100)}%` }"
            />
          </div>
          <div v-else class="gauge__pillar-track">
            <div class="gauge__pillar-track-placeholder" />
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped lang="postcss">
  .gauge {
    @apply rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-700 dark:bg-slate-800;
  }

  .gauge__inner {
    @apply flex flex-col items-center gap-8 sm:flex-row;
  }

  .gauge__svg-wrapper {
    @apply flex shrink-0 flex-col items-center;
  }

  .gauge__track {
    stroke: var(--surface-3);
  }

  .gauge__needle {
    stroke: var(--text-primary);
  }

  .gauge__needle-hub {
    fill: var(--text-primary);
  }

  .gauge__score {
    fill: var(--text-primary);
  }

  .gauge__scale-label {
    fill: var(--text-tertiary);
  }

  .gauge__svg {
    @apply w-64; /* antes w-44, ahora más grande para apreciar detalles */
  }

  .gauge__score-label {
    @apply mt-2 text-center;
  }

  .gauge__score-level {
    @apply text-base font-bold; /* antes text-sm */
  }

  .gauge__score-level--critical {
    @apply text-danger-600;
  }

  .gauge__score-level--warning {
    @apply text-warning-700 dark:text-warning-400;
  }

  .gauge__score-level--healthy {
    @apply text-primary-700 dark:text-primary-400;
  }

  .gauge__score-level--optimal {
    @apply text-success-700 dark:text-success-400;
  }

  .gauge__pillars {
    @apply min-w-0 flex-1 space-y-3; /* más espacio entre filas */
  }

  .gauge__pillars-header {
    @apply flex items-center gap-3 border-b border-neutral-100 pb-1.5;
  }

  .gauge__pillars-col {
    @apply text-sm font-semibold text-neutral-600 dark:text-neutral-400;
  }

  .gauge__pillars-col--label {
    @apply flex-1;
  }

  .gauge__pillars-col--score {
    @apply w-8 text-right;
  }

  .gauge__pillars-col--max {
    @apply w-8 text-right;
  }

  .gauge__pillar {
    @apply space-y-1.5;
  }

  .gauge__pillar-row {
    @apply flex items-center gap-3;
  }

  .gauge__pillar-label {
    @apply flex-1 text-sm text-neutral-600; /* antes text-xs */
  }

  .gauge__pillar-score {
    @apply w-8 text-right text-sm font-semibold text-neutral-700;
  }

  .gauge__pillar-pending {
    @apply flex-1 text-sm text-neutral-600 dark:text-neutral-400;
  }

  .gauge__pillar-max {
    @apply w-8 text-right text-sm text-neutral-600 dark:text-neutral-400;
  }

  .gauge__pillar-track {
    @apply h-2 w-full overflow-hidden rounded-full bg-neutral-100; /* altura aumentada */
  }

  .gauge__pillar-track-placeholder {
    @apply h-full w-full rounded-full bg-neutral-100;
  }

  .gauge__pillar-bar {
    @apply h-full rounded-full transition-all duration-700;
  }

  .gauge__pillar-bar--high {
    @apply bg-primary-500;
  }

  .gauge__pillar-bar--medium {
    @apply bg-warning-500;
  }

  .gauge__pillar-bar--low {
    @apply bg-danger-400;
  }
</style>
