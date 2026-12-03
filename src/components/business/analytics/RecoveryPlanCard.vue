<script setup lang="ts">
  import Button from '@/components/atoms/button/Button.vue'
  import Card from '@/components/atoms/card/Card.vue'
  import Heading from '@/components/atoms/typography/Heading.vue'
  import Text from '@/components/atoms/typography/Text.vue'
  import MoneyInput from '@/components/molecules/input/MoneyInput.vue'
  import Select from '@/components/molecules/select/Select.vue'
  import TextArea from '@/components/molecules/textarea/TextArea.vue'
  import ModalWizard from '@/components/organisms/modal-wizard/ModalWizard.vue'
  import type { RecoveryPlanResponse } from '@/composables/api/useAnalyticsApi'
  import { useRecoveryPlanApplication } from '@/composables/application/useRecoveryPlanApplication'
  import { useFeedback } from '@/composables/useFeedBack'
  import { type Currency, formatCurrency } from '@/utils/currency'

  const props = defineProps<{
    plan: RecoveryPlanResponse
    currency: Currency
  }>()

  const { setSavingsPaused, withdrawFromEmergencyFund } = useRecoveryPlanApplication()
  const { success: successToast, error: errorToast } = useFeedback()

  const money = (value: number) => formatCurrency(value, props.currency)

  const showPauseModal = ref(false)
  const isSaving = ref(false)

  const pausedSince = computed(() =>
    props.plan.savingsPausedAt
      ? new Date(props.plan.savingsPausedAt).toLocaleDateString('es-CO', {
          day: 'numeric',
          month: 'long'
        })
      : ''
  )

  const changePause = async (paused: boolean) => {
    if (!props.plan.budgetId || isSaving.value) return
    isSaving.value = true
    const result = await setSavingsPaused(props.plan.budgetId, paused)
    isSaving.value = false

    if (!result.success) {
      errorToast(
        paused ? 'No se pudo pausar el ahorro' : 'No se pudo reactivar el ahorro',
        result.message ?? 'Inténtalo de nuevo.'
      )
      return
    }
    showPauseModal.value = false
    if (paused) {
      successToast(
        'Ahorro pausado',
        result.skippedSavings === 1
          ? 'Un ahorro pendiente quedó omitido.'
          : `${result.skippedSavings} ahorros pendientes quedaron omitidos.`
      )
    } else {
      successToast('Ahorro reactivado', 'Los próximos ingresos vuelven a generar ahorro.')
    }
  }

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

  // --- Usar el fondo de emergencia ---
  const showWithdrawModal = ref(false)
  const withdrawGoalId = ref('')
  const withdrawAmount = ref(0)
  const withdrawReason = ref('')

  const REASON_MIN = 10
  const REASON_MAX = 200

  const fundGoals = computed(() => props.plan.emergencyFund.goals.filter(g => g.maxWithdrawal > 0))
  const selectedFundGoal = computed(() => fundGoals.value.find(g => g.id === withdrawGoalId.value))
  const maxWithdrawal = computed(() => selectedFundGoal.value?.maxWithdrawal ?? 0)

  const canUseFund = computed(
    () =>
      props.plan.eligible &&
      props.plan.actionsEnabled &&
      shortfall.value &&
      Boolean(props.plan.budgetId)
  )

  const amountError = computed(() => {
    if (!(withdrawAmount.value > 0)) return 'Escribe cuánto vas a retirar.'
    if (withdrawAmount.value > maxWithdrawal.value) {
      return `Puedes retirar como máximo ${money(maxWithdrawal.value)}.`
    }
    return ''
  })

  const reasonError = computed(() =>
    withdrawReason.value.trim().length < REASON_MIN
      ? `Cuéntanos por qué es una emergencia (mínimo ${REASON_MIN} caracteres).`
      : ''
  )

  const goalOptions = computed(() =>
    fundGoals.value.map(goal => ({
      label: `${goal.name} (${money(goal.balance)})`,
      value: goal.id
    }))
  )

  const openWithdrawModal = () => {
    const first = fundGoals.value[0]
    withdrawGoalId.value = first?.id ?? ''
    withdrawAmount.value = first?.maxWithdrawal ?? 0
    withdrawReason.value = ''
    showWithdrawModal.value = true
  }

  watch(withdrawGoalId, () => {
    // Al cambiar de meta el monto propuesto vuelve a ser lo máximo que permite esa meta
    withdrawAmount.value = maxWithdrawal.value
  })

  const confirmWithdraw = async () => {
    if (!props.plan.budgetId || isSaving.value || amountError.value || reasonError.value) return
    isSaving.value = true
    const result = await withdrawFromEmergencyFund({
      budgetId: props.plan.budgetId,
      goalId: withdrawGoalId.value,
      amount: withdrawAmount.value,
      reason: withdrawReason.value.trim()
    })
    isSaving.value = false

    if (!result.success) {
      errorToast('No se pudo usar el fondo', result.message ?? 'Inténtalo de nuevo.')
      return
    }
    showWithdrawModal.value = false
    successToast(
      'Fondo de emergencia usado',
      `Retiraste ${money(result.result.withdrawn)}. Ya está disponible en tu presupuesto.`
    )
  }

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
        <Text v-if="plan.eligible" size="sm" color="muted">
          Tu carga de deuda está {{ levelText }}. Esto es lo mínimo para cubrir el mes.
        </Text>
        <Text v-else size="sm" color="muted">Tu carga de deuda ya no es alta.</Text>
      </div>
    </div>

    <dl v-if="plan.eligible" class="recovery-plan__rows">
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

    <p v-if="plan.eligible && shortfall" class="recovery-plan__note">
      Ni recortando todo lo que no es esencial el ingreso alcanza para el mínimo.
    </p>
    <p v-if="plan.eligible" class="recovery-plan__note">{{ fundText }}</p>

    <div v-if="plan.eligible && plan.cuttableExpenses.length > 0" class="recovery-plan__cuttable">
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

    <div v-if="plan.eligible" class="recovery-plan__actions">
      <NuxtLink :to="budgetLink">
        <Button variant="primary" size="sm" icon="edit_note">Revisar gastos planificados</Button>
      </NuxtLink>
    </div>

    <!-- Fondo de emergencia: solo con la carga crítica, hasta lo que falta del mínimo -->
    <div v-if="canUseFund" class="recovery-plan__pause">
      <template v-if="plan.emergencyFund.maxWithdrawal > 0">
        <Heading level="h4" size="base" weight="semibold">Usar el fondo de emergencia</Heading>
        <Text size="sm" color="muted">
          Puedes retirar hasta {{ money(plan.emergencyFund.maxWithdrawal) }} para cubrir lo que te
          falta este mes. Es para una emergencia real: queda registrado y baja el saldo de tu fondo.
        </Text>
        <div class="recovery-plan__actions">
          <Button variant="outline" size="sm" icon="savings" @click="openWithdrawModal">
            Usar el fondo de emergencia
          </Button>
        </div>
      </template>
      <Text v-else-if="plan.emergencyFund.withdrawnThisMonth > 0" size="sm" color="muted">
        Este mes ya usaste {{ money(plan.emergencyFund.withdrawnThisMonth) }} de tu fondo de
        emergencia: es todo lo que faltaba para cubrir tu mínimo.
      </Text>
    </div>

    <!-- Ahorro del presupuesto: pausar solo con la carga crítica; reactivar siempre -->
    <div class="recovery-plan__pause">
      <template v-if="plan.savingsPaused">
        <Heading level="h4" size="base" weight="semibold">
          Ahorro pausado desde el {{ pausedSince }}
        </Heading>
        <Text size="sm" color="muted">
          Los ingresos nuevos de este presupuesto no generan ahorro y los ahorros pendientes
          quedaron omitidos.
          {{ plan.eligible ? '' : 'Tu carga de deuda ya no es alta: puedes reactivarlo.' }}
        </Text>
        <div class="recovery-plan__actions">
          <Button variant="primary" size="sm" :loading="isSaving" @click="changePause(false)">
            Reactivar el ahorro
          </Button>
        </div>
      </template>
      <template v-else-if="plan.actionsEnabled && plan.budgetId">
        <Heading level="h4" size="base" weight="semibold">Pausar el ahorro</Heading>
        <Text size="sm" color="muted">
          Con la carga de deuda crítica puedes dejar de apartar ahorro en este presupuesto mientras
          te recuperas. Puedes reactivarlo cuando quieras.
        </Text>
        <div class="recovery-plan__actions">
          <Button variant="outline" size="sm" icon="pause_circle" @click="showPauseModal = true">
            Pausar el ahorro de este presupuesto
          </Button>
        </div>
      </template>
      <Text v-else-if="plan.eligible" size="xs" color="muted">
        Pausar el ahorro estará disponible si tu carga de deuda llega a nivel crítico.
      </Text>
    </div>

    <ModalWizard v-model:show="showWithdrawModal">
      <div class="recovery-plan__modal">
        <Heading level="h3" size="lg">Usar el fondo de emergencia</Heading>
        <Text size="sm" color="muted">
          El dinero sale de tu fondo y entra como disponible en tu presupuesto. Úsalo solo si es una
          emergencia: queda registrado con tu motivo.
        </Text>
        <Select
          v-if="goalOptions.length > 1"
          v-model="withdrawGoalId"
          name="withdraw-goal"
          label="Fondo"
          :options="goalOptions"
        />
        <MoneyInput
          v-model="withdrawAmount"
          label="Monto a retirar"
          :currency="currency"
          required
        />
        <Text size="xs" color="muted">Máximo: {{ money(maxWithdrawal) }}</Text>
        <Text v-if="amountError" size="xs" class="recovery-plan__error">{{ amountError }}</Text>
        <TextArea
          id="withdraw-reason"
          v-model="withdrawReason"
          name="withdraw-reason"
          label="¿Por qué es una emergencia?"
          placeholder="Ej: No alcanza para pagar el arriendo de este mes"
          :maxlength="REASON_MAX"
          :rows="3"
          required
        />
        <Text v-if="reasonError" size="xs" class="recovery-plan__error">{{ reasonError }}</Text>
        <div class="recovery-plan__modal-actions">
          <Button
            variant="primary"
            size="sm"
            :loading="isSaving"
            :disabled="Boolean(amountError || reasonError)"
            @click="confirmWithdraw"
          >
            Retirar {{ money(withdrawAmount > 0 ? withdrawAmount : 0) }}
          </Button>
          <Button variant="ghost" size="sm" @click="showWithdrawModal = false">Cancelar</Button>
        </div>
      </div>
    </ModalWizard>

    <ModalWizard v-model:show="showPauseModal">
      <div class="recovery-plan__modal">
        <Heading level="h3" size="lg">¿Pausar el ahorro de este presupuesto?</Heading>
        <ul class="recovery-plan__modal-list">
          <li>Los ahorros pendientes de este presupuesto quedan omitidos.</li>
          <li>Los ingresos nuevos no generan ahorro mientras esté pausado.</li>
          <li>El porcentaje de ahorro del presupuesto no cambia.</li>
          <li>
            Al reactivarlo, lo omitido no se restaura: solo los ingresos nuevos vuelven a ahorrar.
          </li>
        </ul>
        <div class="recovery-plan__modal-actions">
          <Button variant="primary" size="sm" :loading="isSaving" @click="changePause(true)">
            Pausar el ahorro
          </Button>
          <Button variant="ghost" size="sm" @click="showPauseModal = false">Cancelar</Button>
        </div>
      </div>
    </ModalWizard>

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

  .recovery-plan__pause {
    @apply flex flex-col gap-2 border-t border-amber-200 pt-4 empty:hidden dark:border-amber-500/30;
  }

  .recovery-plan__modal {
    @apply flex flex-col gap-3 p-2;
  }

  .recovery-plan__modal-list {
    @apply list-disc space-y-1 pl-5 text-sm text-neutral-700 dark:text-neutral-300;
  }

  .recovery-plan__error {
    @apply text-danger-600 dark:text-danger-400;
  }

  .recovery-plan__modal-actions {
    @apply flex gap-2;
  }
</style>
