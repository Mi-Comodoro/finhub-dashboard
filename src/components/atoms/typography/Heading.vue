<script setup lang="ts">
  import type {
    HeadingColor,
    HeadingLevel,
    HeadingSize,
    HeadingWeight
  } from './types/heading.types'

  interface HeadingProps {
    /** HTML heading level (semantic) */
    level?: HeadingLevel
    /** Visual size (can be different from level for visual hierarchy) */
    size?: HeadingSize
    /** Font weight */
    weight?: HeadingWeight
    /** Text color */
    color?: HeadingColor
    /** Make text uppercase */
    uppercase?: boolean
    /** Add letter spacing */
    tracking?: 'tight' | 'normal' | 'wide' | 'wider' | 'widest'
    /** Custom classes */
    className?: string
  }

  const props = withDefaults(defineProps<HeadingProps>(), {
    level: 'h2',
    size: 'base',
    weight: 'semibold',
    color: 'primary',
    uppercase: false,
    tracking: 'normal',
    className: ''
  })

  const sizeClasses = {
    xs: 'text-xs',
    sm: 'text-sm',
    base: 'text-base',
    lg: 'text-lg',
    xl: 'text-xl',
    '2xl': 'text-2xl',
    '3xl': 'text-3xl',
    '4xl': 'text-4xl',
    '5xl': 'text-5xl'
  }

  const weightClasses = {
    light: 'font-light',
    normal: 'font-normal',
    medium: 'font-medium',
    semibold: 'font-semibold',
    bold: 'font-bold',
    extrabold: 'font-extrabold'
  }

  const colorClasses = {
    primary: 'text-slate-900 dark:text-white',
    secondary: 'text-secondary-700 dark:text-secondary-300',
    muted: 'text-slate-600 dark:text-slate-400',
    accent: 'text-primary-700 dark:text-teal-300',
    success: 'text-success-700 dark:text-success-400',
    warning: 'text-warning-800 dark:text-warning-400',
    error: 'text-danger-700 dark:text-danger-400',
    white: 'text-white',
    black: 'text-black dark:text-neutral-100'
  }

  const trackingClasses = {
    tight: 'tracking-tight',
    normal: 'tracking-normal',
    wide: 'tracking-wide',
    wider: 'tracking-wider',
    widest: 'tracking-widest'
  }

  // Auto line-height: large headings are tighter, mid headings snug
  const autoLeading = computed(() => {
    if (['2xl', '3xl', '4xl'].includes(props.size)) return 'leading-tight'
    if (['lg', 'xl'].includes(props.size)) return 'leading-snug'
    return ''
  })

  const computedClasses = computed(() =>
    [
      'font-sans',
      sizeClasses[props.size],
      weightClasses[props.weight],
      colorClasses[props.color],
      trackingClasses[props.tracking],
      autoLeading.value,
      props.uppercase ? 'uppercase' : '',
      props.className
    ]
      .filter(Boolean)
      .join(' ')
  )
</script>

<template>
  <component :is="level" :class="computedClasses">
    <slot />
  </component>
</template>
