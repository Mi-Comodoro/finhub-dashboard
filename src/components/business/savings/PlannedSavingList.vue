<script setup lang="ts">
  import { computed, onMounted, ref, watch } from 'vue'

  import AlertBanner from '@/components/atoms/alert-banner/AlertBanner.vue'
  import Badge from '@/components/atoms/badge/Badge.vue'
  import EmptyStateIllustration from '@/components/atoms/empty-state-illustration/EmptyStateIllustration.vue'
  import Icon from '@/components/atoms/icons/Icon.vue'
  import Heading from '@/components/atoms/typography/Heading.vue'
  import Text from '@/components/atoms/typography/Text.vue'
  import { useBudgetEditable } from '@/composables/application/useBudgetEditable'
  import { useGoalsApplication } from '@/composables/application/useGoalsApplication'
  import { useRecoveryPlanApplication } from '@/composables/application/useRecoveryPlanApplication'
  import { useSavingPlannedApplication } from '@/composables/application/useSavingPlannedApplication'
  import { useFinancesStore } from '@/stores/finances.store'
  import DateUtils from '@/utils/date'
  import { getGoalIcon } from '@/utils/goals.utils'
  import { useToast } from '~/components/organisms/toast/useToast'
  import type { PlannedSavingSummary } from '~/types/domain'

  const props = withDefaults(
    defineProps<{
      budgetId?: string
      /** Porcentaje de ahorro del presupuesto; sin él se omite la cifra */
      savingsPercentage?: number
    }>(),
    {
      budgetId: '',
      savingsPercentage: undefined
    }
  )

  const financesStore = useFinancesStore()

  // Con el ahorro pausado por el plan de recuperación, el aviso de ahorro automático no aplica
  const { recoveryPlan } = useRecoveryPlanApplication()
  const savingsPaused = computed(
    () =>
      recoveryPlan.value?.savingsPaused === true && recoveryPlan.value.budgetId === props.budgetId
  )

  const {
    isLoading,
    savingsPending,
    markAsCompleted,
    fetchByBudget,
    savingProgress,
    savingsAmount,
    assignGoal
  } = useSavingPlannedApplication()

  const { goals, fetchGoals } = useGoalsApplication()
  const { show } = useToast()

  const currency = computed(() => financesStore.defaultCurrency)
  const assigningItemId = ref<string | null>(null)
  const { isEditableById, hintById } = useBudgetEditable()
  const isEditable = computed(() => isEditableById(props.budgetId))
  const blockHint = computed(() => (isEditable.value ? undefined : hintById(props.budgetId)))

  const openGoalPickerFor = ref<string | null>(null)

  const toggleGoalPicker = (itemId: string) => {
    openGoalPickerFor.value = openGoalPickerFor.value === itemId ? null : itemId
  }
  const closeGoalPicker = () => {
    openGoalPickerFor.value = null
  }

  // ------------------------------------------------------------------
  // Datos y lógica de agrupación
  // ------------------------------------------------------------------
  const items = computed(() => savingsPending.value ?? [])

  const itemsByGroup = computed(() => {
    const groups: Record<string, PlannedSavingSummary[]> = {}
    for (const item of items.value) {
      const source = item.plannedIncome?.source ?? 'Sin fuente'
      if (!groups[source]) groups[source] = []
      groups[source]!.push(item)
    }
    return groups
  })

  // Estado de colapso (true = colapsado, false = expandido)
  const collapsedGroups = ref<Record<string, boolean>>({})

  // Inicializar todos los grupos como expandidos
  const initCollapsedState = () => {
    const state: Record<string, boolean> = {}
    const sources = Object.keys(itemsByGroup.value)
    sources.forEach((source, index) => {
      state[source] = index !== 0 // primero expandido, el resto colapsado
    })
    collapsedGroups.value = state
  }

  // Alternar colapso
  const toggleGroup = (source: string) => {
    collapsedGroups.value[source] = !collapsedGroups.value[source]
  }

  // Total pendiente por grupo
  const pendingAmountByGroup = (source: string) => {
    return items.value
      .filter(
        item => item.status === 'pending' && (item.plannedIncome?.source ?? 'Sin fuente') === source
      )
      .reduce((sum, item) => sum + (item.amount ?? 0), 0)
  }

  // ------------------------------------------------------------------
  // Estilos para íconos según la razón de la meta
  // ------------------------------------------------------------------
  const reasonTextMap: Record<string, string> = {
    emergency: 'text-red-600',
    elderly: 'text-amber-600',
    home: 'text-orange-600',
    school: 'text-blue-600',
    flight: 'text-sky-600',
    medical_services: 'text-rose-600',
    payments: 'text-green-600',
    trending_up: 'text-emerald-600',
    directions_car: 'text-neutral-600',
    shopping_cart: 'text-secondary-600'
  }

  const reasonBgMap: Record<string, string> = {
    emergency: 'bg-red-100',
    elderly: 'bg-amber-100',
    home: 'bg-orange-100',
    school: 'bg-blue-100',
    flight: 'bg-sky-100',
    medical_services: 'bg-rose-100',
    payments: 'bg-green-100',
    trending_up: 'bg-emerald-100',
    directions_car: 'bg-neutral-100',
    shopping_cart: 'bg-secondary-100'
  }

  const getIconClasses = (reason: string | undefined) => {
    if (!reason) return 'rounded-md p-2 bg-gray-100 text-gray-600'
    const textClass = reasonTextMap[reason] || 'text-gray-600'
    const bgClass = reasonBgMap[reason] || 'bg-gray-100'
    return `rounded-md p-2 ${bgClass} ${textClass}`
  }

  // ------------------------------------------------------------------
  // Acciones
  // ------------------------------------------------------------------
  const done = async (itemId: string) => {
    const success = await markAsCompleted(itemId)
    if (success) {
      show({
        type: 'success',
        title: 'Operacion Exitosa',
        description: 'Abono Realizado con Exito!'
      })
    }
  }
  const assignGoalToItem = async (itemId: string, savingGoalId: string) => {
    assigningItemId.value = itemId
    const { success } = await assignGoal(itemId, savingGoalId)
    assigningItemId.value = null
    if (success) {
      show({
        type: 'success',
        title: 'Meta asignada',
        description: 'El ahorro fue vinculado a la meta correctamente.'
      })
    }
  }

  const loadItems = async () => {
    if (!props.budgetId) return
    await Promise.all([fetchByBudget(props.budgetId), fetchGoals()])
    initCollapsedState()
  }

  onMounted(loadItems)
  watch(
    () => props.budgetId,
    async (budgetId, previousBudgetId) => {
      if (budgetId && budgetId !== previousBudgetId) await loadItems()
    }
  )
</script>

<template>
  <SectionCard
    icon="savings"
    icon-variant="primary"
    title="Plan de Ahorro"
    :sub-title="
      savingsPercentage
        ? `${savingsPercentage}% del total de tus Ingresos`
        : 'Del total de tus Ingresos'
    "
    class="planned-saving-list"
  >
    <template #action>
      <div class="planned-saving-list__action">
        <Badge>{{ savingsPending?.length }} Pendientes</Badge>
        <Text size="xs">
          {{ savingProgress }}% Ejecutado de
          <Badge variant="info">{{ formatCurrency(savingsAmount, currency) }}</Badge>
        </Text>
      </div>
    </template>
    <AlertBanner v-if="savingsPaused" variant="danger" icon="pause_circle">
      El ahorro de este presupuesto está pausado por tu plan de recuperación: los ingresos nuevos no
      generan ahorro. Puedes reactivarlo desde Analítica, en Salud Financiera.
    </AlertBanner>
    <AlertBanner v-else variant="warning" icon="info">
      Tu ahorro se activa con cada ingreso: apartamos
      {{ savingsPercentage ? `el ${savingsPercentage}%` : 'una parte' }}
      cuando recibes dinero, para mantener tu plan en marcha de forma real y constante.
    </AlertBanner>
    <!-- Estado de carga -->
    <div v-if="isLoading" class="planned-saving-list__loading">
      <div v-for="i in 3" :key="i" class="planned-saving-list__skeleton">
        <div
          class="planned-saving-list__skeleton-line planned-saving-list__skeleton-line--lg"
        ></div>
        <div
          class="planned-saving-list__skeleton-line planned-saving-list__skeleton-line--md"
        ></div>
        <div
          class="planned-saving-list__skeleton-line planned-saving-list__skeleton-line--sm"
        ></div>
      </div>
    </div>

    <!-- Sin datos -->
    <div v-else-if="items.length === 0" class="planned-saving-list__empty">
      <EmptyStateIllustration
        type="no-transactions"
        class="planned-saving-list__empty-illustration"
      />
      <Heading level="h3" size="lg" weight="semibold">No hay ahorros planeados</Heading>
      <Text size="sm" color="muted">
        Cuando existan programaciones de ahorro para este presupuesto, aparecerán aquí.
      </Text>
    </div>

    <!-- Lista de grupos colapsables -->
    <div v-else class="planned-saving-list__groups">
      <div
        v-for="(groupItems, source) in itemsByGroup"
        :key="source"
        class="planned-saving-list__group"
      >
        <!-- Cabecera clickeable -->
        <div class="planned-saving-list__group-header" @click="toggleGroup(source)">
          <div class="planned-saving-list__group-title">
            <Icon
              :name="collapsedGroups[source] ? 'chevron_right' : 'expand_more'"
              size="md"
              class="planned-saving-list__group-icon"
            />
            <Heading level="h3" size="sm" class="planned-saving-list__group-name">
              {{ translate[source] || source }}
            </Heading>
          </div>
          <div class="planned-saving-list__group-badges">
            <Badge variant="info" size="xs" class="planned-saving-list__group-badge--desktop">
              {{ formatCurrency(pendingAmountByGroup(source), financesStore.defaultCurrency) }}
            </Badge>
            <Badge size="xs">
              {{ groupItems.length }} {{ groupItems.length === 1 ? 'meta' : 'metas' }}
            </Badge>
          </div>
        </div>

        <!-- Contenido colapsable con animación -->
        <Transition name="collapse">
          <div v-show="!collapsedGroups[source]" class="planned-saving-list__group-content">
            <div class="planned-saving-list__items">
              <!-- Item interno — mejorado -->
              <div v-for="item in groupItems" :key="item.id" class="planned-saving-list__item">
                <!-- Izquierda: ícono + nombre + cuenta -->
                <div class="planned-saving-list__item-info">
                  <Icon
                    :name="getGoalIcon(item.savingGoal?.reason)"
                    size="2xl"
                    :class-name="getIconClasses(item.savingGoal?.reason)"
                  />
                  <div class="planned-saving-list__item-details">
                    <Heading
                      level="h3"
                      size="sm"
                      weight="extrabold"
                      class="planned-saving-list__item-name"
                    >
                      {{ (item.savingGoal?.name || 'Sin meta asignada').toUpperCase() }}
                    </Heading>
                    <Text size="xs" color="muted" class="planned-saving-list__item-account">
                      {{ item.account?.name ?? 'Cuenta no definida' }}
                    </Text>
                    <!-- Selector de meta para ahorros sin meta vinculada -->
                    <div
                      v-if="!item.savingGoalId && goals.length > 0"
                      class="planned-saving-list__goal-picker"
                    >
                      <button
                        class="planned-saving-list__assign-btn"
                        :disabled="!isEditable"
                        :title="blockHint"
                        @click.stop="toggleGoalPicker(item.id)"
                      >
                        <span class="material-symbols-outlined planned-saving-list__assign-icon">
                          add_link
                        </span>
                        Asignar meta
                      </button>
                      <template v-if="openGoalPickerFor === item.id">
                        <div
                          class="planned-saving-list__goal-overlay"
                          @click.stop="closeGoalPicker"
                        />
                        <div class="planned-saving-list__goal-panel">
                          <Text
                            size="xs"
                            color="muted"
                            class="planned-saving-list__goal-panel-title"
                          >
                            Selecciona una meta
                          </Text>
                          <button
                            v-for="goal in goals"
                            :key="goal.id"
                            class="planned-saving-list__goal-option"
                            :disabled="assigningItemId === item.id"
                            @click.stop="assignGoalToItem(item.id, goal.id).then(closeGoalPicker)"
                          >
                            <span
                              class="material-symbols-outlined planned-saving-list__goal-option-icon"
                            >
                              {{ getGoalIcon(goal.reason) }}
                            </span>
                            <span class="planned-saving-list__goal-option-name">
                              {{ goal.name }}
                            </span>
                          </button>
                        </div>
                      </template>
                    </div>
                  </div>
                </div>

                <!-- Derecha: monto + fecha + acciones -->
                <div class="planned-saving-list__item-actions">
                  <div class="planned-saving-list__item-amount--desktop">
                    <Text size="sm" weight="bold" class="planned-saving-list__item-amount-value">
                      {{ formatCurrency(item.amount, financesStore.defaultCurrency) }}
                    </Text>
                    <Text size="xs" color="muted" class="planned-saving-list__item-date">
                      {{ DateUtils.formatDate(item.date) }}
                    </Text>
                  </div>
                  <!-- En mobile solo el monto, sin fecha -->
                  <Text size="sm" weight="bold" class="planned-saving-list__item-amount--mobile">
                    {{ formatCurrency(item.amount, financesStore.defaultCurrency) }}
                  </Text>
                  <div class="planned-saving-list__item-buttons">
                    <Button
                      v-if="item.status === 'pending'"
                      icon="check"
                      size="sm"
                      icon-only
                      :disabled="!isEditable"
                      :title="blockHint"
                      @click.stop="done(item.id)"
                    />
                    <Button icon="skip_next" size="sm" icon-only />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </Transition>
      </div>
    </div>
  </SectionCard>
</template>

<style scoped lang="postcss">
  .planned-saving-list__action {
    @apply flex items-center gap-2;
  }

  .planned-saving-list__loading {
    @apply space-y-3;
  }

  .planned-saving-list__skeleton {
    @apply animate-pulse rounded-md border border-slate-100 bg-slate-50 p-4;
  }

  .planned-saving-list__skeleton-line {
    @apply rounded bg-slate-200;
  }

  .planned-saving-list__skeleton-line--lg {
    @apply mb-3 h-4 w-40;
  }

  .planned-saving-list__skeleton-line--md {
    @apply mb-2 h-3 w-28;
  }

  .planned-saving-list__skeleton-line--sm {
    @apply h-3 w-24;
  }

  .planned-saving-list__empty {
    @apply flex flex-col items-center gap-3 py-12 text-center;
  }

  .planned-saving-list__empty-illustration {
    @apply mx-auto h-32 w-32;
  }

  .planned-saving-list__groups {
    @apply space-y-3;
  }

  .planned-saving-list__group {
    @apply rounded-md border border-slate-200 bg-white;
    @apply dark:border-neutral-700 dark:bg-neutral-800;
  }

  .planned-saving-list__group-header {
    @apply flex cursor-pointer items-center justify-between gap-2 p-4 transition-colors hover:bg-slate-50;
    @apply dark:hover:bg-neutral-700/50;
  }

  .planned-saving-list__group-title {
    @apply flex min-w-0 items-center gap-2;
  }

  .planned-saving-list__group-icon {
    @apply shrink-0 text-slate-600 dark:text-slate-400;
  }

  .planned-saving-list__group-name {
    @apply truncate;
  }

  .planned-saving-list__group-badges {
    @apply flex shrink-0 items-center gap-2;
  }

  .planned-saving-list__group-badge--desktop {
    @apply hidden sm:inline-flex;
  }

  .planned-saving-list__group-content {
    @apply border-t border-slate-100 p-4 pt-2;
    @apply dark:border-neutral-700;
  }

  .planned-saving-list__items {
    @apply space-y-4;
  }

  .planned-saving-list__item {
    @apply flex items-center justify-between gap-3 border-b border-slate-100 py-3 last:border-b-0 last:pb-0;
    @apply dark:border-neutral-700;
  }

  .planned-saving-list__item-info {
    @apply flex min-w-0 items-center gap-3;
  }

  .planned-saving-list__item-details {
    @apply min-w-0;
  }

  .planned-saving-list__item-name {
    @apply truncate;
  }

  .planned-saving-list__item-account {
    @apply truncate;
  }

  .planned-saving-list__item-actions {
    @apply flex shrink-0 items-center gap-3;
  }

  .planned-saving-list__item-amount--desktop {
    @apply hidden text-right sm:block;
  }

  .planned-saving-list__item-amount-value {
    @apply whitespace-nowrap;
  }

  .planned-saving-list__item-date {
    @apply whitespace-nowrap;
  }

  .planned-saving-list__item-amount--mobile {
    @apply whitespace-nowrap sm:hidden;
  }

  .planned-saving-list__item-buttons {
    @apply flex gap-2;
  }

  .planned-saving-list__assign-btn {
    @apply mt-1 flex items-center gap-1 text-xs font-medium text-primary-700 transition-colors hover:text-primary-800 dark:text-primary-400;
  }

  .planned-saving-list__assign-icon {
    @apply text-sm;
  }

  .planned-saving-list__goal-picker {
    @apply relative;
  }

  .planned-saving-list__goal-overlay {
    @apply fixed inset-0 z-10;
  }

  .planned-saving-list__goal-panel {
    @apply absolute left-0 top-full z-20 mt-1 w-56 rounded-lg border border-neutral-200 bg-white p-2 shadow-lg;
    @apply dark:border-neutral-700 dark:bg-neutral-800;
  }

  .planned-saving-list__goal-panel-title {
    @apply block px-2 py-1 text-xs font-semibold uppercase text-neutral-600 dark:text-neutral-400;
  }

  .planned-saving-list__goal-option {
    @apply flex w-full items-center gap-2 rounded-md px-2 py-2 text-left text-sm text-neutral-700 hover:bg-neutral-100 disabled:cursor-wait disabled:opacity-50;
    @apply dark:text-neutral-300 dark:hover:bg-neutral-700;
  }

  .planned-saving-list__goal-option-icon {
    @apply text-base text-neutral-600 dark:text-neutral-400;
  }

  .planned-saving-list__goal-option-name {
    @apply truncate;
  }

  /* Animación suave para el colapso */
  .collapse-enter-active,
  .collapse-leave-active {
    transition: all 0.25s ease-out;
    overflow: hidden;
  }
  .collapse-enter-from,
  .collapse-leave-to {
    opacity: 0;
    max-height: 0;
  }
  .collapse-enter-to,
  .collapse-leave-from {
    opacity: 1;
    max-height: 1000px; /* suficientemente grande para el contenido */
  }
</style>
