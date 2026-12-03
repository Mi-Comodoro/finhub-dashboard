import { useAuth } from '@/composables/useAuth'
import { useSessionWatcher } from '@/composables/useSessionWatcher'
import { useAuthStore } from '@/stores/auth.store'

// Application: aviso de sesión por expirar / expirada (sin perder la pantalla actual)
export const useSessionAlertApplication = () => {
  const authStore = useAuthStore()
  const route = useRoute()
  const { clearAllState } = useAuth()
  const { refreshSession } = useSessionWatcher()

  const alert = computed(() => authStore.sessionAlert)
  const isRetrying = ref(false)

  const loginLocation = () => ({ path: '/', query: { redirect: route.fullPath } })

  // Inicia sesión en esta pestaña: se limpia la sesión y se vuelve a la ruta actual después del login
  const goToLogin = async () => {
    const target = loginLocation()
    await clearAllState()
    await navigateTo(target)
  }

  // Inicia sesión en otra pestaña y conserva esta tal cual (formularios a medias incluidos)
  const openLoginInNewTab = () => {
    const { href } = useRouter().resolve(loginLocation())
    window.open(href, '_blank', 'noopener')
  }

  const retry = async () => {
    isRetrying.value = true
    try {
      return await refreshSession({ force: true })
    } finally {
      isRetrying.value = false
    }
  }

  return { alert, isRetrying, goToLogin, openLoginInNewTab, retry }
}
