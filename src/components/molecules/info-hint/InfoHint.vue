<script setup lang="ts">
  import { nextTick, onBeforeUnmount, ref, useId, watch } from 'vue'

  import type { InfoHintProps } from './types/info-hint.types'

  withDefaults(defineProps<InfoHintProps>(), { tone: 'default' })

  const BUBBLE_WIDTH = 256
  const EDGE_GAP = 8

  const bubbleId = useId()
  const buttonRef = ref<HTMLButtonElement | null>(null)
  const bubbleRef = ref<HTMLElement | null>(null)
  const open = ref(false)
  const position = ref({ top: 0, left: 0 })

  // La burbuja se dibuja en el body para que las tarjetas con overflow oculto no la recorten
  const place = () => {
    const rect = buttonRef.value?.getBoundingClientRect()
    if (!rect) return
    const center = rect.left + rect.width / 2 - BUBBLE_WIDTH / 2
    const maxLeft = window.innerWidth - BUBBLE_WIDTH - EDGE_GAP
    position.value = {
      top: rect.bottom + EDGE_GAP,
      left: Math.max(EDGE_GAP, Math.min(center, maxLeft))
    }
  }

  // Si la burbuja no cabe debajo del ícono, se abre hacia arriba
  const flipIfNeeded = () => {
    const rect = buttonRef.value?.getBoundingClientRect()
    const height = bubbleRef.value?.getBoundingClientRect().height
    if (!rect || !height) return
    const fitsBelow = rect.bottom + EDGE_GAP + height <= window.innerHeight - EDGE_GAP
    const fitsAbove = rect.top - EDGE_GAP - height >= EDGE_GAP
    if (!fitsBelow && fitsAbove) {
      position.value = { ...position.value, top: rect.top - EDGE_GAP - height }
    }
  }

  const show = () => {
    place()
    open.value = true
    nextTick(flipIfNeeded)
  }
  const hide = () => {
    open.value = false
  }
  const toggle = () => (open.value ? hide() : show())

  watch(open, isOpen => {
    if (!import.meta.client) return
    const method = isOpen ? 'addEventListener' : 'removeEventListener'
    window[method]('scroll', hide, true)
    window[method]('resize', hide)
  })

  onBeforeUnmount(() => {
    if (!import.meta.client) return
    window.removeEventListener('scroll', hide, true)
    window.removeEventListener('resize', hide)
  })
</script>

<template>
  <span class="info-hint" @mouseenter="show" @mouseleave="hide">
    <button
      ref="buttonRef"
      type="button"
      class="info-hint__button"
      :class="{ 'info-hint__button--on-dark': tone === 'on-dark' }"
      :aria-label="label"
      :aria-expanded="open"
      :aria-describedby="open ? bubbleId : undefined"
      @click.stop="toggle"
      @focus="show"
      @blur="hide"
      @keydown.esc="hide"
    >
      <span class="material-symbols-outlined info-hint__icon" aria-hidden="true">info</span>
    </button>
    <Teleport to="body">
      <span
        v-if="open"
        :id="bubbleId"
        ref="bubbleRef"
        role="tooltip"
        class="info-hint__bubble"
        :style="{
          top: `${position.top}px`,
          left: `${position.left}px`,
          width: `${BUBBLE_WIDTH}px`
        }"
      >
        {{ text }}
      </span>
    </Teleport>
  </span>
</template>

<style scoped lang="postcss">
  .info-hint {
    @apply relative inline-flex shrink-0 items-center;
  }

  /* Área táctil de 44 px sin agrandar el encabezado de la tarjeta */
  .info-hint__button {
    @apply relative inline-flex h-6 w-6 items-center justify-center rounded-full text-slate-600 transition-colors;
    @apply hover:text-primary-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-700;
    @apply dark:text-slate-400 dark:hover:text-primary-300 dark:focus-visible:outline-primary-300;
  }

  .info-hint__button--on-dark {
    @apply text-primary-100 hover:text-white focus-visible:outline-white dark:text-primary-100 dark:hover:text-white dark:focus-visible:outline-white;
  }

  .info-hint__button::after {
    content: '';
    @apply absolute -inset-2.5;
  }

  .info-hint__icon {
    font-size: 18px;
  }

  .info-hint__bubble {
    @apply fixed z-[60] rounded-lg bg-slate-900 px-3 py-2 text-xs font-medium leading-snug text-white shadow-lg;
    @apply dark:bg-slate-100 dark:text-slate-900;
  }
</style>
