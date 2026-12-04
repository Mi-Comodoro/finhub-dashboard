<!-- layouts/dashboard.vue -->
<script setup lang="ts">
  import { computed, provide } from 'vue'
  import { THEME_KEY } from 'vue-echarts'

  import BudgetNotActiveModal from '@/components/business/budget/BudgetNotActiveModal.vue'
  import PolicyUpdateModal from '@/components/business/legal/PolicyUpdateModal.vue'
  import DeletionBanner from '@/components/business/privacy/DeletionBanner.vue'
  import DashboardHeader from '@/components/organisms/header/DashboardHeader.vue'
  import DashboardSidebar from '@/components/organisms/sidebar/DashboardSidebar.vue'
  import { useBudgetNotActiveModal } from '@/composables/application/useBudgetNotActiveModal'
  import { useNotificationsApplication } from '@/composables/application/useNotificationsApplication'
  import { useNotificationsSocket } from '@/composables/useNotificationsSocket'
  import { useSidebar } from '@/composables/useSidebar'
  import { useTheme } from '@/composables/useTheme'
  import { useTimezone } from '@/composables/useTimezone'
  import { CHART_DARK_THEME, CHART_LIGHT_THEME } from '@/utils/chart-theme'

  const sidebar = useSidebar()
  // Todas las gráficas (ECharts) siguen el modo claro u oscuro de la app
  const { isDark } = useTheme()
  provide(
    THEME_KEY,
    computed(() => (isDark.value ? CHART_DARK_THEME : CHART_LIGHT_THEME))
  )
  // Sincroniza la zona horaria del usuario con DateUtils
  useTimezone()

  const isOpen = computed({
    get: () => sidebar.isOpen.value,
    set: val => (sidebar.isOpen.value = val)
  })

  const { isOpen: isBudgetNotActiveOpen, close: closeBudgetNotActive } = useBudgetNotActiveModal()
  const goToBudget = async () => {
    closeBudgetNotActive()
    await navigateTo('/dashboard/budget')
  }

  const { loadNotifications } = useNotificationsApplication()
  const { connect } = useNotificationsSocket()

  onMounted(async () => {
    await loadNotifications()
    await connect()
  })
</script>

<template>
  <div class="dashboard-layout">
    <div class="dashboard-layout__overlay">
      <ClientOnly>
        <div class="dashboard-layout__overlay-inner">
          <ToastContainer />
          <!-- Ahora v-model sí podrá cambiar el valor de isOpen -->
          <Slideover v-model:open="isOpen">
            <div class="dashboard-layout__slideover">
              <DashboardSidebar
                class="dashboard-layout__mobile-sidebar"
                @navigate="sidebar.close"
              />
            </div>
          </Slideover>
        </div>
      </ClientOnly>
    </div>

    <div class="dashboard-container">
      <!-- SIDEBAR DESKTOP: Aquí usamos isCollapsed directamente del composable -->
      <aside class="dashboard-sidebar" :class="sidebar.isCollapsed.value ? 'lg:w-20' : 'lg:w-64'">
        <DashboardSidebar :is-collapsed="sidebar.isCollapsed.value" />
      </aside>

      <main class="dashboard-main">
        <div class="dashboard-header-fixed">
          <div class="dashboard-header__wrapper">
            <DashboardHeader />
          </div>
        </div>

        <div class="dashboard-scroll-area">
          <div class="dashboard-view-wrapper">
            <ClientOnly>
              <DeletionBanner />
            </ClientOnly>
            <slot />
          </div>
        </div>
      </main>
    </div>

    <!-- Last in the DOM: it must stay above any other modal -->
    <ClientOnly>
      <BudgetNotActiveModal
        :show="isBudgetNotActiveOpen"
        @close="closeBudgetNotActive"
        @go-to-budget="goToBudget"
      />
      <PolicyUpdateModal />
    </ClientOnly>
  </div>
</template>

<style scoped lang="postcss">
  .dashboard-layout {
    @apply fixed inset-0 flex h-screen w-screen overflow-hidden;
    background-color: var(--surface-base);
  }

  .dashboard-layout__overlay {
    @apply relative z-[50];
  }

  .dashboard-layout__overlay-inner {
    @apply pointer-events-none fixed inset-0 z-[100];
  }

  .dashboard-layout__slideover {
    @apply pointer-events-auto h-full w-64 bg-white dark:bg-slate-900;
  }

  .dashboard-layout__mobile-sidebar {
    @apply !flex h-full w-full;
  }

  .dashboard-container {
    @apply flex h-full w-full;
    min-height: 0; /* Necesario para respetar el overflow del hijo */
  }

  .dashboard-sidebar {
    @apply hidden h-screen shrink-0 flex-col overflow-y-hidden border-r border-slate-200 bg-white transition-all duration-300 ease-in-out dark:border-slate-800 dark:bg-slate-900 lg:flex;
    /* Evita que el scroll del contenido se propague al sidebar o al body */
    overscroll-behavior: contain;
    /* Aseguramos altura completa sin depender de clases externas */
    height: 100vh;
  }

  .dashboard-main {
    @apply flex h-screen min-w-0 flex-1 flex-col;
    /* Clave para que .dashboard-scroll-area pueda hacer scroll */
  }

  .dashboard-header-fixed {
    @apply w-full shrink-0 bg-transparent;
    /* El header permanece fijo en su posición gracias a que no está dentro del área de scroll */
  }

  .dashboard-header__wrapper {
    @apply mx-auto w-full max-w-[1440px] py-2 lg:px-4 xl:px-2;
  }

  .dashboard-scroll-area {
    @apply h-screen flex-1 overflow-y-auto;
    background-color: var(--surface-base);
  }

  .dashboard-view-wrapper {
    @apply mx-auto w-full max-w-[1440px] pb-12 pt-6 lg:px-4 xl:px-2;
  }

  @screen lg {
    :deep(.dashboard-layout__header button[title='menu']),
    :deep(.dashboard-layout__header button[aria-label='menu']) {
      display: none !important;
    }
  }
</style>
