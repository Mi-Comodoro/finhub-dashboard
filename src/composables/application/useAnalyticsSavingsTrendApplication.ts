import type { Ref } from 'vue'

import { useSavingsApi } from '@/composables/api/useSavingsApi'
import { useFinancesStore } from '@/stores/finances.store'
import type { Currency } from '@/utils/currency'

const MONTH_LABELS = [
  'Ene',
  'Feb',
  'Mar',
  'Abr',
  'May',
  'Jun',
  'Jul',
  'Ago',
  'Sep',
  'Oct',
  'Nov',
  'Dic'
]

export function useAnalyticsSavingsTrendApplication(year: Ref<number>) {
  const savingsApi = useSavingsApi()
  const financesStore = useFinancesStore()
  const currency = computed(() => (financesStore.defaultCurrency as Currency) ?? 'COP')

  const fetchSavingsForYear = async (yr: number) => {
    const { result: goals } = await savingsApi.getGoals()
    if (!goals?.length) return []

    const results = await Promise.all(goals.map(g => savingsApi.getGoalContributions(g.id)))

    return results
      .flatMap(r => (r.success && r.result ? r.result : []))
      .filter(t => new Date(t.transactionDate).getFullYear() === yr)
  }

  const { data: rawTransactions, status } = useAsyncData(
    'analyticsSavingsTrend',
    () => fetchSavingsForYear(year.value),
    { watch: [year], server: false }
  )

  // With server:false the status is 'idle' during SSR: count it as loading so server and client render the same skeleton
  const isLoading = computed(() => status.value === 'idle' || status.value === 'pending')

  const savingsByMonth = computed(() => {
    const months = Array.from({ length: 12 }, (_, i) => ({
      month: i + 1,
      label: MONTH_LABELS[i] ?? '',
      actual: 0
    }))

    for (const t of rawTransactions.value ?? []) {
      const month = new Date(t.transactionDate).getMonth()
      const entry = months[month]
      if (entry) entry.actual += Number(t.amount)
    }

    return months
  })

  const totalSaved = computed(() => savingsByMonth.value.reduce((acc, m) => acc + m.actual, 0))

  const bestMonth = computed(() =>
    savingsByMonth.value.reduce<(typeof savingsByMonth.value)[number] | undefined>(
      (best, m) => (!best || m.actual > best.actual ? m : best),
      undefined
    )
  )

  const monthlyAvg = computed(() => {
    const activeMonths = savingsByMonth.value.filter(m => m.actual > 0).length
    return totalSaved.value / (activeMonths || 1)
  })

  return { savingsByMonth, isLoading, totalSaved, bestMonth, monthlyAvg, currency }
}
