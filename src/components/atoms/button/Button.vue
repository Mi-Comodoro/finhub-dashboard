<script setup lang="ts">
  import { computed } from 'vue'

  import type { ButtonProps } from './types/button.types'

  const props = withDefaults(defineProps<ButtonProps>(), {
    type: 'button',
    variant: 'primary',
    size: 'md',
    iconPosition: 'left',
    disabled: false,
    loading: false,
    iconOnly: false,
    icon: '',
    fullWidth: false
  })

  /* =========================
   * Helpers
   * =======================*/

  const tooltipText = computed(() => (props.iconOnly && props.icon ? props.icon : undefined))

  const iconOrderClass = computed(() =>
    props.iconPosition === 'right' ? 'btn__icon--right' : 'btn__icon--left'
  )

  /* =========================
   * BEM Modifiers
   * =======================*/

  const classes = computed(() => ({
    [`btn--${props.variant}`]: true,
    [`btn--${props.size}`]: true,
    'btn--icon-only': props.iconOnly,
    'btn--loading': props.loading,
    'btn--full': props.fullWidth
  }))
</script>

<template>
  <button
    :type="type"
    :disabled="disabled"
    class="btn"
    :class="classes"
    :title="tooltipText"
    :aria-label="tooltipText"
  >
    <!-- Loader -->
    <svg v-if="loading" class="btn__loader" viewBox="0 0 24 24">
      <circle
        cx="12"
        cy="12"
        r="10"
        fill="none"
        stroke="currentColor"
        stroke-width="4"
        class="btn__loader-track"
      />
      <path fill="currentColor" class="btn__loader-arc" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z" />
    </svg>

    <!-- Icon -->
    <span
      v-if="icon && !loading"
      class="btn__icon material-symbols-outlined"
      :class="iconOrderClass"
    >
      {{ icon }}
    </span>

    <!-- Text -->
    <span v-if="$slots.default && !iconOnly && !loading" class="btn__text">
      <slot />
    </span>
  </button>
</template>

<style scoped lang="postcss">
  /* =========================
   Base
   =======================*/

  .btn {
    @apply inline-flex select-none items-center justify-center gap-2 rounded-md font-medium transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-white disabled:cursor-not-allowed disabled:opacity-50 dark:focus:ring-offset-slate-900;
  }

  /* =========================
   Sizes
   =======================*/

  /* En pantallas menores a 768 px (táctiles) todos los botones miden al menos 44 px de alto:
     WCAG 2.5.8 exige 24 px, y 44 px es la recomendación de WCAG 2.5.5 y de Apple */
  .btn--xs {
    @apply min-h-7 px-2 py-0 text-xs max-md:min-h-11;
  }

  .btn--sm {
    @apply min-h-8 px-3 py-0 text-xs max-md:min-h-11;
  }

  .btn--md {
    @apply min-h-10 px-4 py-2 text-sm max-md:min-h-11;
  }

  .btn--lg {
    @apply min-h-12 px-6 py-3 text-base;
  }

  /* Icon only */

  /* =========================
   Icon Only
   =======================*/

  .btn--icon-only {
    @apply gap-0;
  }

  .btn--icon-only.btn--xs {
    @apply h-7 w-7 max-md:h-11 max-md:w-11;
  }

  .btn--icon-only.btn--sm {
    @apply h-8 w-8 max-md:h-11 max-md:w-11;
  }

  .btn--icon-only.btn--md {
    @apply h-10 w-10 max-md:h-11 max-md:w-11;
  }

  .btn--icon-only.btn--lg {
    @apply h-12 w-12;
  }

  /* =========================
   Variants
   =======================*/

  .btn--primary {
    @apply bg-primary-900 text-white hover:bg-primary-900 focus:ring-primary-500 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500 disabled:opacity-50;
  }

  .btn--secondary {
    @apply bg-secondary-600 text-white hover:bg-secondary-700 focus:ring-secondary-500 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500 disabled:opacity-50;
  }

  .btn--outline {
    @apply border border-slate-300 bg-transparent text-slate-900 hover:bg-slate-50 focus:ring-secondary-500 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500;
    @apply dark:border-slate-600 dark:text-slate-100 dark:hover:bg-slate-700/50;
  }

  .btn--danger {
    @apply bg-danger-600 text-white hover:bg-danger-700 focus:ring-danger-500 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500;
  }

  .btn--ghost {
    @apply border border-slate-200 bg-neutral-100 text-slate-900 hover:bg-slate-100 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500;
    @apply dark:border-slate-700 dark:bg-neutral-800 dark:text-slate-100 dark:hover:bg-neutral-700;
  }

  /* =========================
   States
   =======================*/

  .btn--full {
    @apply w-full;
  }

  /* =========================
   Elements
   =======================*/

  .btn__icon {
    @apply text-base;
  }

  .btn__icon--right {
    @apply order-last;
  }

  .btn__icon--left {
    @apply order-first;
  }

  .btn__loader {
    @apply h-4 w-4 animate-spin;
  }

  .btn__loader-track {
    @apply opacity-25;
  }

  .btn__loader-arc {
    @apply opacity-75;
  }

  .btn__text {
    @apply leading-none;
  }
</style>
