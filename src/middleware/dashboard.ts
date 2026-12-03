import { useAuth } from '@/composables/useAuth'
import { useSession } from '@/composables/useSession'
import { ACCESS_TOKEN } from '~/common/constants'

export default defineNuxtRouteMiddleware(async to => {
  if (!to.path.startsWith('/dashboard') && !to.path.startsWith('/admin')) {
    return
  }

  // On SSR: if the access-token cookie is present, let session.client.ts recover the session
  if (import.meta.server && useCookie(ACCESS_TOKEN).value) {
    return
  }

  const { authStore } = useSession()

  // auth.global.ts already verified the session via API — trust its result here
  if (!authStore.isVerified || !authStore.isAuthenticated || !authStore.user) {
    authStore.clearAuth()
    return navigateTo({ path: '/', query: { redirect: to.fullPath } })
  }

  if (authStore.isSessionExpired) {
    // Antes de dar la sesión por perdida, intentar renovarla (el refresh token dura 7 días)
    if (import.meta.client) {
      const { refreshSession } = useSessionWatcher()
      if ((await refreshSession({ silent: true, force: true })) === 'ok') return
      const { triggerSessionExpiredModal } = useAuth()
      triggerSessionExpiredModal()
      return abortNavigation()
    }
    authStore.clearAuth()
    return navigateTo({ path: '/', query: { redirect: to.fullPath } })
  }

  if (!authStore.isOnboardingCompleted && to.path !== '/dashboard') {
    return navigateTo('/dashboard')
  }
})
