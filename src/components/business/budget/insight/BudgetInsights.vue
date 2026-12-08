<script setup lang="ts">
  import SplitProgressBar from '@/components/molecules/split-progress-bar/SplitProgressBar.vue'
  import { usePlannedIncomeApplication } from '@/composables/application/usePlannedIncomeApplication'
  import { useBudgetBalancePresenter } from '@/composables/presenters/useBudgetBalancePresenter'
  import { useBudgetInsightsPresenter } from '@/composables/presenters/useBudgetInsightsPresenter'

  import type { BudgetInsightsData } from './types'

  withDefaults(
    defineProps<{
      budgetStatus?: 'PLANNED' | 'ACTIVE' | 'CLOSED'
    }>(),
    {
      budgetStatus: 'PLANNED'
    }
  )
  const { plan, receivedIncome, receivedFromPlanned, additionalIncome } =
    useBudgetInsightsPresenter()
  const {
    currency,
    realSavings: generatedSavings,
    available,
    reservedSavings,
    carriedIn,
    committed,
    savingsExecutedPct: pctSavingsExecuted
  } = useBudgetBalancePresenter()

  // --- PLANNED (base estática del mes) ---
  const { expectedAmount, savingsAmount, needsAmount, wantsAmount } = usePlannedIncomeApplication()

  // --- Porcentajes de progreso ---
  const pctOfExpected = (amount: number) =>
    expectedAmount.value > 0 ? Math.round((amount / expectedAmount.value) * 100) : 0
  // Lo recibido se lee en dos partes: lo esperado que ya llegó y lo adicional
  const pctIncomeReceived = computed(() => pctOfExpected(receivedFromPlanned.value))
  const pctAdditionalIncome = computed(() => pctOfExpected(additionalIncome.value))
  const receivedIncomeSubtitle = computed(() =>
    additionalIncome.value > 0
      ? `${pctIncomeReceived.value} % de lo esperado + ${pctAdditionalIncome.value} % adicional`
      : `${pctIncomeReceived.value} % de lo esperado`
  )

  // --- Cards fase PLANNED ---
  const plannedCards = computed<BudgetInsightsData[]>(() => [
    {
      id: 'expected-income',
      title: 'Ingreso esperado',
      amount: expectedAmount.value,
      currencyCode: currency.value,
      iconName: 'account_balance_wallet',
      variant: 'primary'
    },
    {
      id: 'estimated-savings',
      title: 'Ahorro estimado',
      subtitle: `${plan.value?.limits?.savings ?? 0}% del ingreso`,
      amount: savingsAmount.value,
      currencyCode: currency.value,
      iconName: 'savings',
      variant: 'gold'
    },
    {
      id: 'fixed-expenses',
      title: 'Para necesidades',
      subtitle: `50% del ingreso`,
      amount: needsAmount.value,
      currencyCode: currency.value,
      iconName: 'home',
      variant: 'warning'
    },
    {
      id: 'variable-expenses',
      title: 'Para gustos',
      subtitle: `30% del ingreso`,
      amount: wantsAmount.value,
      currencyCode: currency.value,
      iconName: 'shopping_bag',
      variant: 'secondary'
    }
  ])

  // --- Cards fase ACTIVE ---
  const activeCards = computed<BudgetInsightsData[]>(() => [
    {
      id: 'received-income',
      title: 'Ingresos recibidos',
      subtitle: receivedIncomeSubtitle.value,
      amount: receivedIncome.value,
      currencyCode: currency.value,
      iconName: 'account_balance_wallet',
      variant: 'primary'
    },
    {
      id: 'generated-savings',
      title: 'Ahorro Generado',
      subtitle: `${pctSavingsExecuted.value}% Ejecutado`,
      textFooter: 'Los rendimientos no están en este monto; crecen dentro de cada meta.',
      amount: generatedSavings.value,
      currencyCode: currency.value,
      iconName: 'savings',
      variant: 'gold'
    },
    {
      id: 'committed',
      title: 'Comprometido',
      subtitle: 'Gastos y ahorro planificados pendientes',
      amount: committed.value,
      currencyCode: currency.value,
      iconName: 'event_upcoming',
      variant: 'warning'
    },
    {
      id: 'available',
      title: 'Disponible',
      titleColor: 'white',
      textColor: 'white',
      subTitleColor: 'white',
      subtitle: 'Ingresos recibidos − gastos pagados − ahorro separado.',
      textFooter: [
        reservedSavings.value > 0
          ? `Ahorro por aportar: ${formatCurrency(reservedSavings.value, currency.value)}`
          : '',
        carriedIn.value > 0
          ? `Incluye ${formatCurrency(carriedIn.value, currency.value)} que trajiste del presupuesto anterior.`
          : ''
      ]
        .filter(Boolean)
        .join(' · '),
      amount: available.value,
      currencyCode: currency.value,
      iconName: 'account_balance',
      variant: 'accent'
    }
  ])
</script>

<template>
  <div class="budget-insights">
    <template v-if="budgetStatus === 'PLANNED'">
      <FinancialProgressCard v-for="card in plannedCards" :key="card.id" v-bind="card" />
    </template>
    <template v-else>
      <FinancialProgressCard v-for="card in activeCards" :key="card.id" v-bind="card">
        <template v-if="card.id === 'received-income'" #body>
          <SplitProgressBar
            class="budget-insights__split-bar"
            :expected="expectedAmount"
            :received-from-planned="receivedFromPlanned"
            :additional="additionalIncome"
            :currency="currency"
          />
        </template>
      </FinancialProgressCard>
    </template>
  </div>
</template>

<style scoped lang="postcss">
  .budget-insights {
    @apply grid w-full grid-cols-1 gap-4 md:grid-cols-2 2xl:grid-cols-4;
  }

  .budget-insights__split-bar {
    @apply mt-2;
  }
</style>
