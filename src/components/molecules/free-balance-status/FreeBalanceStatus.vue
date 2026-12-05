<script setup lang="ts">
  import type { FreeBalanceStatusProps } from './types/free-balance-status.types'

  withDefaults(defineProps<FreeBalanceStatusProps>(), { hint: '' })
</script>

<template>
  <div class="free-balance-status" :class="`free-balance-status--${level}`" role="status">
    <span class="free-balance-status__chip">
      <span class="material-symbols-outlined free-balance-status__icon" aria-hidden="true">
        {{ icon }}
      </span>
      <span class="free-balance-status__label">{{ label }}</span>
    </span>
    <span v-if="hint" class="free-balance-status__hint">{{ hint }}</span>
  </div>
</template>

<style scoped lang="postcss">
  .free-balance-status {
    @apply flex min-w-0 flex-col items-start gap-1;
  }

  .free-balance-status__chip {
    @apply inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-semibold;
    color: var(--free-status-color);
    border-color: color-mix(in srgb, var(--free-status-color) 45%, transparent);
  }

  .free-balance-status__icon {
    @apply text-base leading-none;
    font-size: 16px;
  }

  .free-balance-status__hint {
    @apply text-xs text-slate-600 dark:text-slate-400;
  }

  .free-balance-status--comfortable {
    --free-status-color: var(--free-comfortable);
  }

  .free-balance-status--tight {
    --free-status-color: var(--free-tight);
  }

  .free-balance-status--critical,
  .free-balance-status--overspent {
    --free-status-color: var(--free-critical);
  }

  .free-balance-status--unknown {
    --free-status-color: var(--text-tertiary);
  }
</style>
