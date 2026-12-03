import { useModalStore } from '@/stores/modal.store'
export function useApiHandler() {
  const { triggerSessionExpiredModal } = useAuth()
  const modalStore = useModalStore()

  const handleError = (error: { status: number; title: string; message: string }) => {
    if (error?.status === 401) {
      // Aviso no destructivo (banner): la persona decide cuándo volver a iniciar sesión
      triggerSessionExpiredModal()
      return
    }

    modalStore.showModal('error', {
      title: error?.title,
      message: error?.message,
      actionLabel: 'Aceptar'
    })
  }

  return { handleError }
}
