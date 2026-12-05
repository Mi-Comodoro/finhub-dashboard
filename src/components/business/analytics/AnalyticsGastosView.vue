<script setup lang="ts">
  import VChart from 'vue-echarts'

  import Button from '@/components/atoms/button/Button.vue'
  import Card from '@/components/atoms/card/Card.vue'
  import EmptyState from '@/components/atoms/empty-state/EmptyState.vue'
  import Heading from '@/components/atoms/typography/Heading.vue'
  import Text from '@/components/atoms/typography/Text.vue'
  import { useAnalyticsExpensesApplication } from '@/composables/application/useAnalyticsExpensesApplication'
  import {
    type BreakdownChartItem,
    useExpensesPresenter
  } from '@/composables/presenters/useExpensesPresenter'
  import type { useAnalyticsPeriod } from '@/composables/useAnalyticsPeriod'
  import { formatCurrency } from '@/utils/currency'

  const period = inject<ReturnType<typeof useAnalyticsPeriod>>('analyticsPeriod')!
  const { selectedYear, selectedMonth } = period

  const { fetchExpensesByCategory, breakdown, breakdownError, currency } =
    useAnalyticsExpensesApplication()
  const { buildBreakdownChartItems, buildBreakdownRows } = useExpensesPresenter()

  const { status, refresh } = await useAsyncData(
    'analytics-expenses-by-category',
    () => fetchExpensesByCategory(selectedYear.value, selectedMonth.value),
    { watch: [selectedYear, selectedMonth], server: false }
  )

  // With server:false the status is 'idle' during SSR: count it as loading so server and client render the same skeleton
  const pending = computed(() => status.value === 'idle' || status.value === 'pending')

  const currentLevel = ref<'bucket' | 'category'>('category')

  const hasData = computed(() => (breakdown.value?.count ?? 0) > 0)

  const chartData = computed(() =>
    breakdown.value && hasData.value
      ? buildBreakdownChartItems(breakdown.value, currentLevel.value)
      : []
  )

  const rows = computed(() =>
    breakdown.value && hasData.value ? buildBreakdownRows(breakdown.value) : []
  )

  const total = computed(() => breakdown.value?.total ?? 0)

  const formatPercentage = (value: number) => `${Number(value).toFixed(1)}%`

  const chartOption = computed(() => ({
    tooltip: {
      trigger: 'item',
      formatter: (params: { name: string; value: number; data: BreakdownChartItem }) =>
        `${params.name}: ${formatCurrency(params.value, currency.value)} (${formatPercentage(params.data.percentage)})`
    },
    legend: { show: false },
    series: [
      {
        type: 'pie',
        radius: ['45%', '70%'],
        center: ['50%', '50%'],
        avoidLabelOverlap: true,
        label: { show: false },
        data: chartData.value,
        emphasis: {
          itemStyle: {
            shadowBlur: 10,
            shadowOffsetX: 0,
            shadowColor: 'rgba(0,0,0,0.25)'
          }
        }
      }
    ]
  }))
</script>

<template>
  <div class="gastos-view">
    <div v-if="pending" class="gastos-view__skeleton" />

    <EmptyState
      v-else-if="breakdownError"
      title="No se pudieron cargar los gastos"
      :description="breakdownError"
    >
      <Button variant="primary" size="sm" @click="refresh()">Reintentar</Button>
    </EmptyState>

    <template v-else>
      <EmptyState
        v-if="!hasData"
        title="Sin gastos este período"
        description="Tus gastos por categoría aparecerán aquí"
      >
        <NuxtLink to="/dashboard/budget" class="analytics-view__empty-cta">
          Ver presupuesto
        </NuxtLink>
      </EmptyState>

      <template v-else>
        <Card class="gastos-view__card">
          <div class="gastos-view__header">
            <Heading level="h3" size="lg" weight="semibold">Distribución de Gastos</Heading>

            <div class="gastos-view__toggle">
              <button
                :class="[
                  'gastos-toggle__btn',
                  { 'gastos-toggle__btn--active': currentLevel === 'bucket' }
                ]"
                @click="currentLevel = 'bucket'"
              >
                Por tipo
              </button>
              <button
                :class="[
                  'gastos-toggle__btn',
                  { 'gastos-toggle__btn--active': currentLevel === 'category' }
                ]"
                @click="currentLevel = 'category'"
              >
                Por categoría
              </button>
            </div>
          </div>

          <div class="gastos-view__body">
            <div class="gastos-view__chart-wrapper">
              <ClientOnly>
                <VChart :option="chartOption" autoresize class="gastos-view__chart" />
                <template #fallback>
                  <div class="gastos-view__chart-fallback">
                    <div class="gastos-view__chart-skeleton" />
                  </div>
                </template>
              </ClientOnly>
            </div>

            <div class="gastos-view__table">
              <div class="gastos-table__header">
                <Text size="xs" weight="semibold" color="muted">Nombre</Text>
                <Text size="xs" weight="semibold" color="muted" class="gastos-table__cell--right">
                  Monto
                </Text>
                <Text size="xs" weight="semibold" color="muted" class="gastos-table__cell--right">
                  %
                </Text>
              </div>

              <div
                v-for="row in rows"
                :key="row.key"
                :class="['gastos-table__row', `gastos-table__row--${row.level}`]"
                :data-testid="`gastos-row-${row.level}`"
              >
                <div class="gastos-table__name">
                  <span class="gastos-table__dot" :style="{ backgroundColor: row.color }" />
                  <Text size="sm" :weight="row.level === 'bucket' ? 'semibold' : 'normal'">
                    {{ row.name }}
                  </Text>
                </div>
                <Text size="sm" weight="medium" class="gastos-table__cell--right">
                  {{ formatCurrency(row.total, currency) }}
                </Text>
                <Text size="sm" color="muted" class="gastos-table__cell--right">
                  {{ formatPercentage(row.percentage) }}
                </Text>
                <div class="gastos-table__bar">
                  <div
                    class="gastos-table__bar-fill"
                    :style="{
                      width: `${Math.min(100, Math.max(0, row.percentage))}%`,
                      backgroundColor: row.color
                    }"
                  />
                </div>
              </div>

              <div class="gastos-table__footer">
                <Text size="sm" weight="semibold">Total</Text>
                <Text size="sm" weight="bold" class="gastos-table__cell--right">
                  {{ formatCurrency(total, currency) }}
                </Text>
                <Text size="sm" color="muted" class="gastos-table__cell--right">100%</Text>
              </div>
            </div>
          </div>
        </Card>
      </template>
    </template>
  </div>
</template>

<style scoped lang="postcss">
  .gastos-view {
    @apply flex flex-col gap-4;
  }

  .gastos-view__skeleton {
    @apply h-96 w-full animate-pulse rounded-xl bg-slate-100;
    @apply dark:bg-neutral-700;
  }

  .analytics-view__empty-cta {
    @apply text-sm font-medium text-primary-700 underline dark:text-primary-400;
  }

  .gastos-view__card {
    @apply p-5;
  }

  .gastos-view__header {
    @apply mb-4 flex flex-wrap items-center justify-between gap-3;
  }

  .gastos-view__toggle {
    @apply flex items-center gap-1 rounded-lg border border-neutral-200 bg-neutral-50 p-1;
    @apply dark:border-neutral-700 dark:bg-neutral-900;
  }

  .gastos-toggle__btn {
    @apply rounded-md px-3 py-1.5 text-sm font-medium text-neutral-600 transition-all duration-150 dark:text-neutral-400;
    @apply hover:bg-white hover:text-neutral-700 hover:shadow-sm;
    @apply dark:hover:bg-neutral-800 dark:hover:text-neutral-200;
  }

  .gastos-toggle__btn--active {
    @apply bg-white text-primary-700 shadow-sm;
    @apply dark:bg-neutral-800 dark:text-primary-400;
  }

  .gastos-view__body {
    @apply grid grid-cols-1 gap-6 md:grid-cols-2 md:items-start;
  }

  .gastos-view__chart-wrapper {
    @apply flex items-center justify-center;
  }

  .gastos-view__chart {
    @apply h-64 w-full;
  }

  .gastos-view__chart-fallback {
    @apply flex h-64 items-center justify-center;
  }

  .gastos-view__chart-skeleton {
    @apply h-full w-full animate-pulse rounded-lg bg-slate-100;
    @apply dark:bg-neutral-700;
  }

  .gastos-view__table {
    @apply flex flex-col divide-y divide-neutral-100 dark:divide-neutral-800;
  }

  .gastos-table__header {
    @apply grid grid-cols-[1fr,auto,auto] gap-3 pb-2;
  }

  .gastos-table__row {
    @apply grid grid-cols-[1fr,auto,auto] items-center gap-x-3 gap-y-1.5 py-2.5;
  }

  .gastos-table__row--category .gastos-table__name {
    @apply pl-4;
  }

  .gastos-table__row--subcategory {
    @apply py-1.5;
  }

  .gastos-table__row--subcategory .gastos-table__name {
    @apply pl-9;
  }

  .gastos-table__bar {
    @apply col-span-3 h-1.5 overflow-hidden rounded-full bg-slate-100;
    @apply dark:bg-neutral-700;
  }

  .gastos-table__bar-fill {
    @apply h-full rounded-full;
  }

  .gastos-table__footer {
    @apply grid grid-cols-[1fr,auto,auto] items-center gap-3 border-t border-neutral-200 pt-3;
    @apply dark:border-neutral-700;
  }

  .gastos-table__name {
    @apply flex items-center gap-2;
  }

  .gastos-table__dot {
    @apply h-3 w-3 shrink-0 rounded-full;
  }

  .gastos-table__cell--right {
    @apply whitespace-nowrap text-right;
  }
</style>
