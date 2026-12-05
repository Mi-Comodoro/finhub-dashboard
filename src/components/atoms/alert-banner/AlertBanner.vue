<!--
  AlertBanner
  Atom component for contextual inline alerts and informational banners
-->

<script setup lang="ts">
  import type { AlertBannerProps, AlertVariant, VariantClasses } from './types/alert-banner.types'

  const props = withDefaults(defineProps<AlertBannerProps>(), {
    variant: 'info',
    icon: undefined,
    title: undefined
  })

  const DEFAULT_ICONS: Record<AlertVariant, string> = {
    info: 'info',
    success: 'check_circle',
    warning: 'warning',
    danger: 'error',
    neutral: 'info',
    secondary: 'auto_awesome'
  }

  const resolvedIcon = computed(() => props.icon ?? DEFAULT_ICONS[props.variant])

  // Estándar de banners informativos: fondo -50, borde -200, icono -700 (AA), título oscuro.
  // `secondary` queda para consejos; `info` es el turquesa de marca.
  const VARIANT_CLASSES: Record<AlertVariant, VariantClasses> = {
    info: {
      wrapper: 'bg-primary-50 border-primary-200 dark:bg-primary-900/20 dark:border-primary-800/40',
      icon: 'text-primary-700 dark:text-primary-400',
      title: 'text-primary-900 dark:text-primary-200'
    },
    success: {
      wrapper: 'bg-success-50 border-success-200 dark:bg-success-900/20 dark:border-success-800/40',
      icon: 'text-success-700 dark:text-success-400',
      title: 'text-success-800 dark:text-success-200'
    },
    warning: {
      wrapper: 'bg-warning-50 border-warning-200 dark:bg-warning-900/20 dark:border-warning-800/40',
      icon: 'text-warning-700 dark:text-warning-400',
      title: 'text-warning-900 dark:text-warning-200'
    },
    danger: {
      wrapper: 'bg-danger-50 border-danger-200 dark:bg-danger-900/20 dark:border-danger-800/40',
      icon: 'text-danger-700 dark:text-danger-400',
      title: 'text-danger-800 dark:text-danger-200'
    },
    neutral: {
      wrapper: 'bg-neutral-50 border-neutral-200 dark:bg-neutral-800 dark:border-neutral-700',
      icon: 'text-neutral-600 dark:text-neutral-400',
      title: 'text-neutral-800 dark:text-neutral-200'
    },
    secondary: {
      wrapper:
        'bg-secondary-50 border-secondary-200 dark:bg-secondary-900/10 dark:border-secondary-800/50',
      icon: 'text-secondary-700 dark:text-secondary-300',
      title: 'text-secondary-800 dark:text-secondary-200'
    }
  }

  // Solo los errores interrumpen al lector de pantalla; el resto es informativo
  const liveRole = computed(() => (props.variant === 'danger' ? 'alert' : 'status'))

  const classes = computed(() => VARIANT_CLASSES[props.variant])
</script>

<template>
  <div class="alert-banner-wrapper">
    <div :class="['alert-banner', classes.wrapper]" :role="liveRole">
      <span
        class="alert-banner__icon material-symbols-outlined"
        :class="classes.icon"
        aria-hidden="true"
      >
        {{ resolvedIcon }}
      </span>

      <div class="alert-banner__content">
        <p v-if="title" :class="['alert-banner__title', classes.title]">
          {{ title }}
        </p>
        <div class="alert-banner__body">
          <slot />
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped lang="postcss">
  .alert-banner-wrapper {
    @apply px-0 pb-4;
  }

  .alert-banner {
    @apply flex items-start gap-3 rounded-md border px-4 py-3;
  }
  .alert-banner__icon {
    @apply mt-0.5 shrink-0 text-[1.1rem] leading-none;
  }
  .alert-banner__content {
    @apply box-content min-w-0 flex-1;
  }
  .alert-banner__title {
    @apply mb-0.5 text-sm font-bold;
  }
  .alert-banner__body {
    @apply text-sm text-neutral-700 dark:text-neutral-300;
  }
</style>
