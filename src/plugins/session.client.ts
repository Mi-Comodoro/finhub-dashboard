export default defineNuxtPlugin(async () => {
  const { isAuthenticated, populateSessionFromServer } = useAuth()
  const { startWatcher } = useSessionWatcher()
  const authStore = useAuthStore()

  // Sesión ya resuelta en el servidor (SSR): solo falta arrancar la renovación en el navegador
  if (isAuthenticated.value) {
    const expiresAt = authStore.session?.sessionExpiresAt
    if (expiresAt) startWatcher(Math.floor(expiresAt.getTime() / 1000), { fresh: false })
  } else {
    try {
      await populateSessionFromServer()

      const expiresAt = authStore.session?.sessionExpiresAt

      if (expiresAt) {
        startWatcher(Math.floor(expiresAt.getTime() / 1000), { fresh: false })
      }
    } catch (error) {
      // Silenciosamente ignorar el error 401 (esperado cuando no hay sesión)
      // Solo loguear errores inesperados
      const fetchError = error as { statusCode?: number; response?: { status?: number } }
      const is401 = fetchError?.statusCode === 401 || fetchError?.response?.status === 401
      if (!is401) {
        console.error('No se pudo restaurar la sesion', error)
      }
    }
  }
})
