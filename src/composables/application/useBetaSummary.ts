import { storeToRefs } from 'pinia'
import { onScopeDispose } from 'vue'

import { useBetaAccessApi } from '~/composables/api/useBetaAccessApi'
import { useBetaAccessStore } from '~/stores/beta-access.store'

/** Seconds between summary refreshes while the tab is visible */
const POLL_INTERVAL_MS = 40_000

/** Admin use cases: beta access summary (pending counter) and its polling */
export const useBetaSummary = () => {
  const store = useBetaAccessStore()
  const { summary } = storeToRefs(store)
  const api = useBetaAccessApi()

  let timer: ReturnType<typeof setInterval> | null = null
  let listening = false

  const loadSummary = async () => {
    try {
      const { success, result } = await api.getSummary()
      if (success) store.setSummary(result)
      return { success }
    } catch {
      // Silent: the next tick retries and the last known value stays on screen
      return { success: false }
    }
  }

  const clearTimer = () => {
    if (timer === null) return
    clearInterval(timer)
    timer = null
  }

  const armTimer = () => {
    clearTimer()
    timer = setInterval(loadSummary, POLL_INTERVAL_MS)
  }

  const handleVisibility = () => {
    if (document.hidden) {
      clearTimer()
      return
    }
    loadSummary()
    armTimer()
  }

  /** Loads now and keeps refreshing; pauses while the tab is hidden */
  const startPolling = () => {
    if (!import.meta.client || listening) return
    listening = true
    document.addEventListener('visibilitychange', handleVisibility)
    if (document.hidden) return
    loadSummary()
    armTimer()
  }

  const stopPolling = () => {
    clearTimer()
    if (!import.meta.client || !listening) return
    listening = false
    document.removeEventListener('visibilitychange', handleVisibility)
  }

  onScopeDispose(stopPolling)

  return { summary, loadSummary, startPolling, stopPolling }
}
