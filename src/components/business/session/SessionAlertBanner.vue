<script setup lang="ts">
  import { computed, onBeforeUnmount, onMounted, ref } from 'vue'

  import AlertBanner from '@/components/atoms/alert-banner/AlertBanner.vue'
  import Button from '@/components/atoms/button/Button.vue'
  import { useSessionAlertApplication } from '@/composables/application/useSessionAlertApplication'

  // Aviso fijo y no bloqueante: la pantalla (y los formularios a medias) siguen intactos
  const { alert, isRetrying, goToLogin, openLoginInNewTab, retry } = useSessionAlertApplication()

  const now = ref(Date.now())
  let ticker: ReturnType<typeof setInterval> | null = null

  onMounted(() => {
    ticker = setInterval(() => (now.value = Date.now()), 1000)
  })
  onBeforeUnmount(() => {
    if (ticker) clearInterval(ticker)
  })

  const remainingMs = computed(() => (alert.value ? alert.value.expiresAtMs - now.value : 0))

  // Un aviso "por expirar" pasa solo a "expirada" cuando se cumple la hora
  const kind = computed(() => {
    if (!alert.value) return null
    if (alert.value.kind === 'expiring' && remainingMs.value <= 0) return 'expired'
    return alert.value.kind
  })

  const countdown = computed(() => {
    const total = Math.max(Math.ceil(remainingMs.value / 1000), 0)
    const minutes = Math.floor(total / 60)
    const seconds = String(total % 60).padStart(2, '0')
    return `${minutes}:${seconds}`
  })

  const title = computed(() => {
    if (kind.value === 'expiring') return `Tu sesión termina en ${countdown.value}`
    if (kind.value === 'offline') return 'No pudimos renovar tu sesión'
    return 'Tu sesión terminó'
  })

  const message = computed(() => {
    if (kind.value === 'expiring')
      return 'Termina lo que estás haciendo y guarda tus cambios. Después inicia sesión de nuevo: volverás a esta misma pantalla.'
    if (kind.value === 'offline')
      return 'Parece que no hay conexión. Revisa tu internet y vuelve a intentarlo; no has perdido nada de lo que escribiste.'
    return 'Por seguridad cerramos tu sesión. Inicia sesión de nuevo y volverás a esta misma pantalla. Si dejaste algo sin guardar, usa «Iniciar sesión en otra pestaña» para conservar esta.'
  })
</script>

<template>
  <div v-if="alert" class="session-alert" role="alert" aria-live="assertive">
    <AlertBanner :variant="kind === 'expired' ? 'danger' : 'warning'" :title="title">
      <p class="session-alert__message">{{ message }}</p>
      <div class="session-alert__actions">
        <Button v-if="kind === 'offline'" size="sm" :loading="isRetrying" @click="retry">
          Reintentar
        </Button>
        <Button v-else size="sm" @click="goToLogin">Iniciar sesión</Button>
        <Button v-if="kind !== 'offline'" size="sm" variant="secondary" @click="openLoginInNewTab">
          Iniciar sesión en otra pestaña
        </Button>
      </div>
    </AlertBanner>
  </div>
</template>

<style scoped lang="postcss">
  .session-alert {
    @apply fixed inset-x-0 top-0 z-[60] mx-auto w-full max-w-2xl p-3 shadow-lg;
  }

  .session-alert__message {
    @apply text-sm;
  }

  .session-alert__actions {
    @apply mt-3 flex flex-wrap gap-2;
  }
</style>
