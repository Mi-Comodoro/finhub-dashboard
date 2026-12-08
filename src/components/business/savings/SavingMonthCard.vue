<script setup lang="ts">
  import Badge from '@/components/atoms/badge/Badge.vue'
  import Card from '@/components/atoms/card/Card.vue'
  import Heading from '@/components/atoms/typography/Heading.vue'
  import { useSavingFulfillmentApplication } from '@/composables/application/useSavingFulfillmentApplication'
  import { useTimezone } from '@/composables/useTimezone'
  import { formatCurrency } from '@/utils/currency'
  import type { SavingFulfillment } from '~/types/api'

  import type { SavingMonthCardProps } from './types/saving-month-card.types'

  const props = defineProps<SavingMonthCardProps>()

  const { loadFulfillment } = useSavingFulfillmentApplication()
  const { formatDate } = useTimezone()
  const data = ref<SavingFulfillment>()

  watch(
    () => [props.budgetId, props.refreshKey],
    async () => {
      const { result } = await loadFulfillment(props.budgetId)
      data.value = result
    },
    { immediate: true }
  )

  // Lo omitido por la pausa no se separó: no se lista
  const rows = computed(() => (data.value?.savings ?? []).filter(s => s.fulfillment !== 'skipped'))

  const STATES = {
    on_time: { label: 'A tiempo', variant: 'success' },
    late: { label: 'Cumplido tarde', variant: 'warning' },
    pending: { label: 'Pendiente', variant: 'default' }
  } as const

  const detail = (saving: SavingFulfillment['savings'][number]) => {
    if (saving.fulfillment === 'on_time') return 'Aportaste dentro del mes.'
    if (saving.fulfillment === 'late' && saving.completedAt)
      return `Aportaste el ${formatDate(new Date(saving.completedAt))}, después de cerrar el mes.`
    return 'Aún no aportas este ahorro.'
  }
</script>

<template>
  <Card v-if="data && rows.length" class="saving-month">
    <div>
      <Heading level="h2" size="lg" weight="bold">Ahorro del mes</Heading>
      <p class="saving-month__summary">
        {{ formatCurrency(data.summary.onTime + data.summary.late, currency) }} de
        {{ formatCurrency(data.summary.separated, currency) }} aportado
      </p>
      <template v-if="data.summary.percentOnTime !== null">
        <p class="saving-month__percent">{{ data.summary.percentOnTime }} % a tiempo</p>
        <p class="saving-month__hint">
          Cuenta lo que aportaste dentro del mes. Lo que aportaste tarde también suma a tu ahorro,
          pero no cambia este porcentaje.
        </p>
      </template>
    </div>
    <ul class="saving-month__list">
      <li v-for="saving in rows" :key="saving.id" class="saving-month__row">
        <div>
          <p class="saving-month__title">
            {{ saving.savingGoal?.name ?? 'Sin meta asignada' }} ·
            {{ formatCurrency(Number(saving.amount), currency) }}
          </p>
          <p class="saving-month__hint">{{ detail(saving) }}</p>
        </div>
        <Badge :variant="STATES[saving.fulfillment as keyof typeof STATES].variant">
          {{ STATES[saving.fulfillment as keyof typeof STATES].label }}
        </Badge>
      </li>
    </ul>
  </Card>
</template>

<style scoped lang="postcss">
  .saving-month {
    @apply flex flex-col gap-4 p-6;
  }
  .saving-month__summary {
    @apply text-sm font-semibold text-neutral-900 dark:text-white;
  }
  .saving-month__percent {
    @apply mt-2 text-sm font-semibold text-warning-700 dark:text-warning-400;
  }
  .saving-month__hint {
    @apply text-xs text-neutral-600 dark:text-neutral-300;
  }
  .saving-month__list {
    @apply flex flex-col divide-y divide-neutral-200 dark:divide-neutral-700;
  }
  .saving-month__row {
    @apply flex items-center justify-between gap-3 py-3;
  }
  .saving-month__title {
    @apply text-sm font-medium text-neutral-900 dark:text-white;
  }
</style>
