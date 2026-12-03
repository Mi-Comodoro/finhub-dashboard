import { useBudgetActions } from '@/composables/application/useBudgetActions'
import { useOnboardingApplication } from '@/composables/application/useOnboardingApplication'
import { usePlannedIncomeApplication } from '@/composables/application/usePlannedIncomeApplication'
import { useSession } from '@/composables/useSession'
import { useAuthStore } from '@/stores/auth.store'
import { useBudgetStore } from '@/stores/budget.store'
import { useModalStore } from '@/stores/modal.store'
import { ONBOARDING_DRAFT_KEY } from '~/common/constants'
import type { OnboardingFormData } from '~/types/ui'
export const useSetupApplication = () => {
  const authStore = useAuthStore()

  const budgetStore = useBudgetStore()
  const { fetchCurrentBudget } = useBudgetActions()
  const { fetchPlannedIncomeByBudgetId } = usePlannedIncomeApplication()
  const { showModal, hideModal } = useModalStore()
  const { completeOnboarding, error: onboardingError } = useOnboardingApplication()
  const { fetchUserMe } = useSession()

  const openOnboarding = ref(false)
  const currentBudgetId = computed(() => budgetStore.currentBudgetPlan?.id ?? null)
  const isUsingPreviousBudget = ref(false)
  const isUsingNextBudget = ref(false)
  const budgetWarningMessage = ref('')
  const budgetNextMessage = ref('')
  const budgetMissingMessage = ref('')
  // Cuando el único presupuesto encontrado ya está cerrado, la persona debe crear el del mes actual
  const needsNewBudget = ref(false)
  const newBudgetLabel = ref('')

  const resetBudgetFallback = () => {
    isUsingPreviousBudget.value = false
    isUsingNextBudget.value = false
    budgetWarningMessage.value = ''
    budgetNextMessage.value = ''
    budgetMissingMessage.value = ''
    needsNewBudget.value = false
    newBudgetLabel.value = ''
  }

  const getPreviousPeriod = () => {
    const now = new Date()
    const previousMonthDate = new Date(now.getFullYear(), now.getMonth() - 1, 1)

    return {
      month: previousMonthDate.getMonth() + 1,
      year: previousMonthDate.getFullYear()
    }
  }

  const getCurrentPeriod = () => {
    const now = new Date()

    return {
      month: now.getMonth() + 1,
      year: now.getFullYear()
    }
  }

  const getNextPeriod = () => {
    const now = new Date()
    const nextMonthDate = new Date(now.getFullYear(), now.getMonth() + 1, 1)

    return {
      month: nextMonthDate.getMonth() + 1,
      year: nextMonthDate.getFullYear()
    }
  }

  const findNextBudget = async (financeId: string) => {
    const nextPeriod = getNextPeriod()
    await fetchCurrentBudget(financeId, nextPeriod.month, nextPeriod.year)
    const nextBudget = budgetStore.currentBudgetPlan

    if (!nextBudget) return null

    isUsingNextBudget.value = true
    budgetNextMessage.value =
      'Tu presupuesto del mes actual está cerrado. Te mostramos el siguiente periodo planificado.'

    return nextBudget.id
  }

  const findPreviousBudget = async (financeId: string) => {
    const previousPeriod = getPreviousPeriod()
    await fetchCurrentBudget(financeId, previousPeriod.month, previousPeriod.year)
    const previousBudget = budgetStore.currentBudgetPlan

    if (!previousBudget) return null

    isUsingPreviousBudget.value = true

    if (previousBudget.status === 'CLOSED') {
      const monthName = (period: { month: number; year: number }) =>
        new Date(period.year, period.month - 1, 1).toLocaleDateString('es', { month: 'long' })
      const current = getCurrentPeriod()
      needsNewBudget.value = true
      newBudgetLabel.value = `Crear presupuesto de ${monthName(current)}`
      budgetWarningMessage.value = `Tu presupuesto de ${monthName(previousPeriod)} de ${previousPeriod.year} ya está cerrado. Crea el de ${monthName(current)} de ${current.year} para seguir registrando movimientos.`
      return previousBudget.id
    }

    budgetWarningMessage.value =
      'No encontramos un presupuesto para el mes actual. Te mostramos el del mes anterior para que puedas revisarlo, cerrarlo y crear manualmente el nuevo periodo.'

    return previousBudget.id
  }

  const onboardingComplete = async () => {
    const budgetId = await loadBudgetPlan()

    if (!budgetId) return
    await fetchPlannedIncomeByBudgetId(budgetId)
    hideModal()
  }
  const handleCompleteSetup = async (data: OnboardingFormData) => {
    const success = await completeOnboarding(data)

    if (!success) {
      // El wizard sigue abierto con lo que la persona ya llenó, para reintentar
      showModal('error', {
        title: 'Error al Completar Onboarding',
        message:
          onboardingError.value ||
          'Hubo un problema al completar el onboarding. Por favor, intenta de nuevo.',
        actionLabel: undefined
      })
      return
    }

    openOnboarding.value = false
    try {
      sessionStorage.removeItem(ONBOARDING_DRAFT_KEY)
    } catch {
      // sessionStorage bloqueado: no hay borrador que limpiar
    }

    showModal('success', {
      title: 'Onboarding Completado',
      message: '¡Tu perfil ha sido configurado exitosamente! Bienvenido a Mi Comodoro.',
      actionLabel: 'Aceptar',
      onAction: onboardingComplete
    })
  }
  const loadBudgetPlan = async () => {
    resetBudgetFallback()
    const user = await fetchUserMe()

    if (user?.finances && user?.finances.id) {
      const financeId = user.finances.id
      const currentPeriod = getCurrentPeriod()

      await fetchCurrentBudget(financeId, currentPeriod.month, currentPeriod.year)

      if (budgetStore.currentBudgetPlan?.id) {
        return budgetStore.currentBudgetPlan.id
      }

      // Current month returned null (e.g. it is CLOSED) — check next month first
      const nextBudgetId = await findNextBudget(financeId)
      if (nextBudgetId) return nextBudgetId

      const previousBudgetId = await findPreviousBudget(financeId)

      if (!previousBudgetId) {
        budgetMissingMessage.value =
          'No encontramos un presupuesto para el mes actual ni uno para el mes anterior. Debes cerrar el periodo anterior y crear manualmente tu nuevo presupuesto.'
      }

      return previousBudgetId
    }

    return null
  }
  const load = async () => {
    const budgetId = await loadBudgetPlan()

    if (!authStore.isOnboardingCompleted) {
      openOnboarding.value = true
      return
    }

    if (!budgetId) return

    await fetchPlannedIncomeByBudgetId(budgetId)
  }
  return {
    budgetMissingMessage,
    budgetWarningMessage,
    budgetNextMessage,
    needsNewBudget,
    newBudgetLabel,
    currentBudgetId,
    isUsingPreviousBudget,
    isUsingNextBudget,
    load,
    loadBudgetPlan,
    handleCompleteSetup,
    openOnboarding
  }
}
