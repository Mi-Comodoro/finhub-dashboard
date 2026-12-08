import { useAuthApi } from '@/composables/api/useAuthApi'
import { useAuthStore } from '@/stores/auth.store'
import { ACCESS_TOKEN_DURATION } from '~/common/constants'

/**
 * Mantiene viva la sesión del navegador.
 *
 * - Renueva el token de acceso unos minutos antes de que caduque, mientras la persona esté activa.
 * - Una sola renovación a la vez: peticiones paralelas y pestañas distintas comparten el mismo
 *   intento (el refresh token se rota en el backend; dos renovaciones simultáneas invalidarían una).
 * - Si la renovación falla de forma definitiva, no se tira nada: se publica un aviso
 *   (`authStore.sessionAlert`) y la pantalla actual sigue intacta hasta que la persona decida.
 */

export type RefreshOutcome = 'ok' | 'expired' | 'transient'

// La cookie del token de acceso vive 15 min aunque el token del backend dure 1 h: manda la menor
const COOKIE_LIFETIME_MS = ACCESS_TOKEN_DURATION * 1000
// Al recargar no se sabe cuánto lleva viva la cookie: se asume que queda poco
const UNKNOWN_AGE_LIFETIME_MS = 6 * 60 * 1000
const REFRESH_BEFORE_MS = 5 * 60 * 1000
/** Sin actividad durante este tiempo no se renueva sola: se renueva al volver a usar la app. */
const IDLE_AFTER_MS = 30 * 60 * 1000
const TRANSIENT_RETRY_MS = 20 * 1000
const MAX_TRANSIENT_RETRIES = 4
const LOCK_NAME = 'mi-comodoro-session-refresh'
const CHANNEL_NAME = 'mi-comodoro-session'

let timer: ReturnType<typeof setTimeout> | null = null
let expiresAtMs = 0
let inflight: Promise<RefreshOutcome> | null = null
let transientRetries = 0
let lastRefreshOkAt = 0
let lastActivity = Date.now()
let listening = false
let channel: BroadcastChannel | null = null

const statusOf = (error: unknown): number | undefined => {
  const e = error as { statusCode?: number; status?: number; response?: { status?: number } }
  return e?.statusCode ?? e?.status ?? e?.response?.status
}

export function useSessionWatcher() {
  const authApi = useAuthApi()
  const authStore = useAuthStore()

  function stopWatcher() {
    if (timer) {
      clearTimeout(timer)
      timer = null
    }
  }

  function applyExpiry(unixSeconds: number, fresh = true) {
    const cap = Date.now() + (fresh ? COOKIE_LIFETIME_MS : UNKNOWN_AGE_LIFETIME_MS)
    expiresAtMs = Math.min(unixSeconds * 1000, cap)
    lastRefreshOkAt = Date.now()
    authStore.setSessionExpiresAt(new Date(expiresAtMs))
    authStore.setSessionAlert(null)
    transientRetries = 0
  }

  function raiseAlert(kind: 'expiring' | 'expired' | 'offline') {
    stopWatcher()
    authStore.setSessionAlert({ kind, expiresAtMs: expiresAtMs || Date.now() })
  }

  /** Una renovación real contra el BFF, serializada entre pestañas con Web Locks. */
  async function doRefresh(force: boolean): Promise<RefreshOutcome> {
    const run = async (): Promise<RefreshOutcome> => {
      // Otra pestaña pudo renovar mientras esperábamos el turno: no hace falta repetirlo.
      if (!force && expiresAtMs - Date.now() > REFRESH_BEFORE_MS + 60 * 1000) return 'ok'

      try {
        const { success, result } = await authApi.refreshToken()
        if (!success || !result?.expiresAt) return 'expired'

        applyExpiry(result.expiresAt)
        channel?.postMessage({ type: 'refreshed', expiresAt: result.expiresAt })
        return 'ok'
      } catch (error) {
        const status = statusOf(error)
        // 401/403: el refresh token ya no sirve. Cualquier otra cosa (red, 5xx) es pasajera.
        return status === 401 || status === 403 ? 'expired' : 'transient'
      }
    }

    if (import.meta.client && navigator.locks) {
      return (await navigator.locks.request(LOCK_NAME, run)) as RefreshOutcome
    }
    return run()
  }

  /**
   * Renueva la sesión (una sola vez aunque lo pidan varios a la vez).
   * Con `silent` no publica avisos: lo usan las peticiones, que ya muestran su propio error.
   * Con `force` renueva aunque la expiración conocida sea lejana (p. ej. tras un 401).
   */
  function refreshSession(options?: {
    silent?: boolean
    force?: boolean
    /** Instante (ms) en que empezó la petición que falló: si ya se renovó después, no se repite */
    since?: number
  }): Promise<RefreshOutcome> {
    if (options?.since && lastRefreshOkAt > options.since) return Promise.resolve('ok')
    if (!inflight) {
      inflight = doRefresh(options?.force ?? false).finally(() => {
        inflight = null
      })
    }

    return inflight.then(outcome => {
      if (outcome === 'ok') {
        scheduleRefresh()
      } else if (!options?.silent && authStore.isAuthenticated) {
        handleFailure(outcome)
      }
      return outcome
    })
  }

  function handleFailure(outcome: RefreshOutcome) {
    if (outcome === 'expired') {
      raiseAlert(expiresAtMs > Date.now() ? 'expiring' : 'expired')
      return
    }

    // Fallo pasajero (sin red, servidor caído): se reintenta unas veces sin molestar
    if (transientRetries < MAX_TRANSIENT_RETRIES) {
      transientRetries += 1
      stopWatcher()
      timer = setTimeout(() => {
        void refreshSession()
      }, TRANSIENT_RETRY_MS)
      return
    }
    raiseAlert('offline')
  }

  function scheduleRefresh() {
    stopWatcher()
    if (!expiresAtMs) return

    const msUntilRefresh = Math.max(expiresAtMs - Date.now() - REFRESH_BEFORE_MS, 0)

    timer = setTimeout(() => {
      timer = null
      // Sin actividad reciente se deja caducar; al volver a usar la app se renueva (onActivity)
      if (Date.now() - lastActivity > IDLE_AFTER_MS) return
      void refreshSession()
    }, msUntilRefresh)
  }

  /** La persona vuelve a usar la app (o a la pestaña): renovar si ya toca o si hay un aviso. */
  function onActivity() {
    const wasIdle = Date.now() - lastActivity > IDLE_AFTER_MS
    lastActivity = Date.now()
    if (!authStore.isAuthenticated && !authStore.sessionAlert) return

    const due = expiresAtMs - Date.now() <= REFRESH_BEFORE_MS
    if (authStore.sessionAlert || (wasIdle && due)) void refreshSession()
  }

  function listen() {
    if (listening || !import.meta.client) return
    listening = true

    // Throttle: una marca de actividad como máximo cada 5 s
    let last = 0
    const mark = () => {
      const now = Date.now()
      if (now - last < 5000) return
      last = now
      onActivity()
    }
    for (const evt of ['pointerdown', 'keydown'] as const) {
      window.addEventListener(evt, mark, { passive: true })
    }
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') onActivity()
    })
    window.addEventListener('online', () => {
      if (authStore.sessionAlert?.kind === 'offline') void refreshSession()
    })

    if (typeof BroadcastChannel !== 'undefined') {
      channel = new BroadcastChannel(CHANNEL_NAME)
      channel.onmessage = ({ data }) => {
        // Otra pestaña renovó o inició sesión: tomar su expiración sin pedir otra renovación
        if (data?.type === 'refreshed' && data.expiresAt) {
          if (authStore.isAuthenticated) applyExpiry(data.expiresAt)
          scheduleRefresh()
        }
      }
    }
  }

  /** `fresh`: la sesión acaba de crearse o renovarse; `false` al recargar la página. */
  function startWatcher(expiresAt?: number, options?: { fresh?: boolean }) {
    if (!import.meta.client) return
    if (!expiresAt || Number.isNaN(expiresAt)) return

    listen()
    applyExpiry(expiresAt, options?.fresh ?? true)
    if (options?.fresh ?? true) channel?.postMessage({ type: 'refreshed', expiresAt })
    scheduleRefresh()
  }

  return { startWatcher, stopWatcher, refreshSession }
}
