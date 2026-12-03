<script setup lang="ts">
  /**
   * StatusIndicator Component
   * Atom-level component for displaying status with dot and text
   */

  interface Props {
    status?: 'active' | 'inactive' | 'pending' | 'error' | 'default'
    text?: string
    size?: 'sm' | 'md' | 'lg'
  }

  const props = withDefaults(defineProps<Props>(), {
    status: 'active',
    text: 'Activo',
    size: 'md'
  })

  const statusClasses = computed(() => {
    const statusMap = {
      active: 'bg-green-500',
      inactive: 'bg-neutral-400',
      pending: 'bg-yellow-500',
      error: 'bg-red-500',
      default: 'bg-green-500'
    }
    return statusMap[props.status]
  })

  const textColors = computed(() => {
    const colorMap = {
      active: 'text-green-700 dark:text-green-400',
      inactive: 'text-neutral-600 dark:text-neutral-400',
      pending: 'text-amber-700 dark:text-amber-400',
      default: 'text-neutral-900 dark:text-neutral-100',
      error: 'text-red-700 dark:text-red-400'
    }
    return colorMap[props.status]
  })

  const sizeClasses = computed(() => {
    const sizeMap = {
      sm: 'h-1.5 w-1.5',
      md: 'h-2 w-2',
      lg: 'h-2.5 w-2.5'
    }
    return sizeMap[props.size]
  })

  const textSizeClasses = computed(() => {
    const textSizeMap = {
      sm: 'text-xs font-medium',
      md: 'text-sm font-semibold',
      lg: 'text-base font-bold'
    }
    return textSizeMap[props.size]
  })
</script>

<template>
  <div class="status-indicator">
    <div class="status-indicator__dot" :class="[statusClasses, sizeClasses]"></div>
    <span :class="[textColors, textSizeClasses]">
      {{ text }}
    </span>
  </div>
</template>

<style scoped lang="postcss">
  .status-indicator {
    @apply flex items-center space-x-2;
  }

  .status-indicator__dot {
    @apply rounded-full;
  }
</style>
