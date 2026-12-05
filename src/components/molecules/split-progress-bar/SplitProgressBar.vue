<script setup lang="ts">
  import { computed } from 'vue'

  import Text from '@/components/atoms/typography/Text.vue'
  import { formatCurrency } from '@/utils/currency'

  import type { SplitProgressBarProps } from './types/split-progress-bar.types'

  const props = withDefaults(defineProps<SplitProgressBarProps>(), { currency: 'COP' })

  const total = computed(() => props.receivedFromPlanned + props.additional)
  // La barra crece más allá de lo esperado cuando hay ingreso adicional; la marca señala el 100 %
  const scale = computed(() => Math.max(props.expected, total.value, 1))
  const pctOfExpected = (amount: number) =>
    props.expected > 0 ? Math.round((amount / props.expected) * 100) : 0
  const widthOf = (amount: number) => `${Math.min((amount / scale.value) * 100, 100)}%`

  const plannedWidth = computed(() => widthOf(props.receivedFromPlanned))
  const additionalWidth = computed(() => widthOf(props.additional))
  const expectedMarkLeft = computed(() => `${(props.expected / scale.value) * 100}%`)
  const showMark = computed(() => props.expected > 0 && total.value > props.expected)

  const plannedTooltip = computed(
    () =>
      `Recibido de lo esperado: ${formatCurrency(props.receivedFromPlanned, props.currency)} (${pctOfExpected(props.receivedFromPlanned)} %)`
  )
  const additionalTooltip = computed(
    () =>
      `Adicional: ${formatCurrency(props.additional, props.currency)} (${pctOfExpected(props.additional)} % de lo esperado)`
  )
  const totalTooltip = computed(
    () =>
      `Total: ${formatCurrency(total.value, props.currency)} (${pctOfExpected(total.value)} % de lo esperado)`
  )
</script>

<template>
  <div class="split-progress-bar">
    <div class="split-progress-bar__track" :title="totalTooltip">
      <div
        class="split-progress-bar__fill split-progress-bar__fill--planned"
        :style="{ width: plannedWidth }"
        :title="plannedTooltip"
      />
      <div
        v-if="additional > 0"
        class="split-progress-bar__fill split-progress-bar__fill--additional"
        :style="{ width: additionalWidth }"
        :title="additionalTooltip"
      />
      <div v-if="showMark" class="split-progress-bar__mark" :style="{ left: expectedMarkLeft }" />
    </div>
    <div class="split-progress-bar__legend">
      <span class="split-progress-bar__legend-item">
        <span class="split-progress-bar__dot split-progress-bar__dot--planned" />
        <Text size="xs" color="muted">Recibido de lo esperado</Text>
      </span>
      <span v-if="additional > 0" class="split-progress-bar__legend-item">
        <span class="split-progress-bar__dot split-progress-bar__dot--additional" />
        <Text size="xs" color="muted">Adicional</Text>
      </span>
    </div>
  </div>
</template>

<style scoped lang="postcss">
  .split-progress-bar {
    @apply flex w-full flex-col gap-2;
  }

  .split-progress-bar__track {
    @apply relative flex h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-700;
  }

  .split-progress-bar__fill {
    @apply h-full transition-all duration-700;
  }

  .split-progress-bar__fill--planned {
    @apply bg-primary-600;
  }

  .split-progress-bar__fill--additional {
    @apply bg-primary-300;
  }

  .split-progress-bar__mark {
    @apply absolute top-0 h-full w-0.5 bg-slate-500;
  }

  .split-progress-bar__legend {
    @apply flex flex-wrap items-center gap-x-3 gap-y-1;
  }

  .split-progress-bar__legend-item {
    @apply flex items-center gap-1;
  }

  .split-progress-bar__dot {
    @apply inline-block h-2 w-2 rounded-full;
  }

  .split-progress-bar__dot--planned {
    @apply bg-primary-600;
  }

  .split-progress-bar__dot--additional {
    @apply bg-primary-300;
  }
</style>
