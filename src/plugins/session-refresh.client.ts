/**
 * Si una petición del BFF responde 401 mientras la persona tiene sesión (el token de acceso
 * caducó o se perdió la cookie), renueva la sesión una sola vez y repite la petición.
 * Así una acción a medias (guardar un formulario, por ejemplo) no se pierde por la caducidad.
 * Las rutas de /api/auth/ quedan fuera para no entrar en bucle.
 */
export default defineNuxtPlugin(() => {
  const authStore = useAuthStore()
  const { refreshSession } = useSessionWatcher()
  const original = globalThis.$fetch

  const isSessionRequest = (request: unknown) => {
    const url = typeof request === 'string' ? request : ((request as Request)?.url ?? '')
    return url.startsWith('/api/') && !url.startsWith('/api/auth/')
  }

  const wrapped = ((request: Parameters<typeof original>[0], options?: object) => {
    const startedAt = Date.now()
    return (original as (r: unknown, o?: object) => Promise<unknown>)(request, options).catch(
      async (error: { statusCode?: number; status?: number }) => {
        const status = error?.statusCode ?? error?.status
        if (status !== 401 || !isSessionRequest(request) || !authStore.isAuthenticated) {
          throw error
        }

        const outcome = await refreshSession({ force: true, since: startedAt })
        if (outcome !== 'ok') throw error

        // Un único reintento, directo al $fetch original (sin pasar de nuevo por este envoltorio)
        return (original as (r: unknown, o?: object) => Promise<unknown>)(request, options)
      }
    )
  }) as typeof original

  Object.assign(wrapped, original)
  globalThis.$fetch = wrapped
})
