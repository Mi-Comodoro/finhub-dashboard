<script setup lang="ts">
  import Button from '@/components/atoms/button/Button.vue'
  import Card from '@/components/atoms/card/Card.vue'
  import Heading from '@/components/atoms/typography/Heading.vue'
  import Text from '@/components/atoms/typography/Text.vue'
  import type { RecoveryPlanResponse } from '@/composables/api/useAnalyticsApi'
  import { type Currency, formatCurrency } from '@/utils/currency'

  const props = defineProps<{
    plan: RecoveryPlanResponse
    currency: Currency
  }>()

  const money = (value: number) => formatCurrency(value, props.currency)

  const levelText = computed(() => (props.plan.level === 'critical' ? 'crítica' : 'en alto riesgo'))

  const shortfall = computed(() => props.plan.incomeAfterMinimum < 0)
  const hasFund = computed(() => props.plan.emergencyFund.goals.length > 0)

  const months = (value: number) =>
    `${value.toLocaleString('es-CO', { maximumFractionDigits: 1 })} ${value === 1 ? 'mes' : 'meses'}`

  const fundText = computed(() => {
    const { balance, shortfallMonths, coverageMonths } = props.plan.emergencyFund
    if (!hasFund.value) return 'No tienes un fondo de emergencia activo.'
    if (shortfall.value && typeof shortfallMonths === 'number') {
      return `Tu fondo de emergencia tiene ${money(balance)} y cubre ${months(shortfallMonths)} de lo que te falta.`
    }
    if (typeof coverageMonths === 'number') {
      return `Tu fondo de emergencia tiene ${money(balance)}: cubre ${months(coverageMonths)} del mínimo.`
    }
    return `Tu fondo de emergencia tiene ${money(balance)}.`
  })

  const budgetLink = computed(() =>
    props.plan.budgetId ? `/dashboard/budget/${props.plan.budgetId}` : '/dashboard/budget'
  )
</script>

<template>
  <Card class="recovery-plan">
    <div class="recovery-plan__header">
      <span class="material-symbols-outlined recovery-plan__icon">health_and_safety</span>
      <div class="recovery-plan__title">
        <Heading level="h3" size="lg" weight="semibold">Plan de recuperación</Heading>
        <Text size="sm" color="muted">
          Tu carga de deuda está {{ levelText }}. Esto es lo mínimo para cubrir el mes.
        </Text>
      </div>
    </div>

    <dl class="recovery-plan__rows">
      <div class="recovery-plan__row">
        <dt>Ingreso mensual</dt>
        <dd>{{ money(plan.monthlyIncome) }}</dd>
      </div>
      <div class="recovery-plan__row">
        <dt>Gastos esenciales</dt>
        <dd>{{ money(plan.essentialExpenses) }}</dd>
      </div>
      <div class="recovery-plan__row">
        <dt>Cuotas de deuda</dt>
        <dd>{{ money(plan.debtPayments) }}</dd>
      </div>
      <div class="recovery-plan__row recovery-plan__row--total">
        <dt>Mínimo de supervivencia</dt>
        <dd>{{ money(plan.survivalMinimum) }}</dd>
      </div>
      <div
        :class="[
          'recovery-plan__row',
          shortfall ? 'recovery-plan__row--shortfall' : 'recovery-plan__row--surplus'
        ]"
      >
        <dt>{{ shortfall ? 'Te faltan' : 'Te sobran' }}</dt>
        <dd>{{ money(Math.abs(plan.incomeAfterMinimum)) }}</dd>
      </div>
    </dl>

    <p v-if="shortfall" class="recovery-plan__note">
      Ni recortando todo lo que no es esencial el ingreso alcanza para el mínimo.
    </p>
    <p class="recovery-plan__note">{{ fundText }}</p>

    <div v-if="plan.cuttableExpenses.length > 0" class="recovery-plan__cuttable">
      <Heading level="h4" size="base" weight="semibold">Gastos que puedes recortar</Heading>
      <Text size="xs" color="muted">
        Gastos planificados pendientes que no marcaste como esenciales:
        {{ money(plan.nonEssentialExpenses) }} en total.
      </Text>
      <ul class="recovery-plan__list">
        <li v-for="expense in plan.cuttableExpenses" :key="expense.id" class="recovery-plan__item">
          <span class="recovery-plan__item-name" :title="expense.name">{{ expense.name }}</span>
          <span class="recovery-plan__item-amount">{{ money(expense.amount) }}</span>
        </li>
      </ul>
    </div>

    <div class="recovery-plan__actions">
      <NuxtLink :to="budgetLink">
        <Button variant="primary" size="sm" icon="edit_note">Revisar gastos planificados</Button>
      </NuxtLink>
    </div>

    <Text size="xs" color="muted">
      Orientación educativa, no asesoría financiera. Las cuotas son las de tus cuentas por pagar: si
      también las planificaste como gasto, cuéntalas una sola vez.
    </Text>
  </Card>
</template>

<style scoped lang="postcss">
  .recovery-plan {
    @apply flex flex-col gap-4 border-amber-200 bg-amber-50/60;
    @apply dark:border-amber-500/30 dark:bg-amber-500/5;
  }

  .recovery-plan__header {
    @apply flex items-start gap-3;
  }

  .recovery-plan__icon {
    @apply text-3xl text-amber-600 dark:text-amber-400;
  }

  .recovery-plan__title {
    @apply flex min-w-0 flex-col;
  }

  .recovery-plan__rows {
    @apply flex flex-col divide-y divide-neutral-200 rounded-lg bg-white px-4 dark:divide-neutral-700 dark:bg-neutral-800;
  }

  .recovery-plan__row {
    @apply flex items-center justify-between gap-3 py-2 text-sm text-neutral-700 dark:text-neutral-300;
  }

  .recovery-plan__row dd {
    @apply font-medium text-neutral-900 dark:text-neutral-100;
  }

  .recovery-plan__row--total {
    @apply font-semibold;
  }

  .recovery-plan__row--shortfall dd {
    @apply text-danger-600 dark:text-danger-400;
  }

  .recovery-plan__row--surplus dd {
    @apply text-primary-700 dark:text-primary-400;
  }

  .recovery-plan__note {
    @apply text-sm text-neutral-700 dark:text-neutral-300;
  }

  .recovery-plan__cuttable {
    @apply flex flex-col gap-2;
  }

  .recovery-plan__list {
    @apply flex flex-col divide-y divide-neutral-200 rounded-lg bg-white px-4 dark:divide-neutral-700 dark:bg-neutral-800;
  }

  .recovery-plan__item {
    @apply flex items-center justify-between gap-3 py-2 text-sm;
  }

  .recovery-plan__item-name {
    @apply min-w-0 flex-1 truncate text-neutral-700 dark:text-neutral-300;
  }

  .recovery-plan__item-amount {
    @apply shrink-0 font-medium text-neutral-900 dark:text-neutral-100;
  }

  .recovery-plan__actions {
    @apply flex;
  }
</style>
