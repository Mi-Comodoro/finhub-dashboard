<script setup lang="ts">
  import { computed } from 'vue'

  import Card from '@/components/atoms/card/Card.vue'
  import Icon from '@/components/atoms/icons/Icon.vue'
  import Text from '@/components/atoms/typography/Text.vue'
  import type { HeadingColor } from '@/components/atoms/typography/types/heading.types'
  import type { TextColor } from '@/components/atoms/typography/types/text.types'
  import CardInfo from '@/components/molecules/card-info/CardInfo.vue'
  import InfoHint from '@/components/molecules/info-hint/InfoHint.vue'
  import { useFinancesStore } from '@/stores/finances.store'
  import { formatCompactCurrency, formatCurrency } from '@/utils/currency'
  import DateUtils from '@/utils/date'
  // Propiedades
  const financeStore = useFinancesStore()
  const props = withDefaults(
    defineProps<{
      title?: string
      /** Líneas máximas del título; las tarjetas de metas usan 1 para que midan igual */
      titleLines?: 1 | 2
      subtitle?: string
      amount?: number | null
      targetAmount?: number
      progressLabel?: string
      targetDate?: string

      iconName?: string
      iconMark?: string
      iconTextClass?: string
      iconBgClass?: string
      currencyTextClass?: string
      showProgressbar?: boolean
      showAlert?: boolean
      /** Explicación corta del indicador; muestra un ícono de ayuda junto al título */
      hint?: string
      progressPercentage?: number
      pendingPercentage?: number
      textFooter?: string
      titleColor?: HeadingColor
      textColor?: HeadingColor
      subTitleColor?: TextColor
      variant?:
        | 'primary'
        | 'secondary'
        | 'success'
        | 'warning'
        | 'danger'
        | 'neutral'
        | 'gold'
        | 'accent'
        | 'custom'
    }>(),
    {
      title: '',
      titleLines: 2,
      subtitle: '',
      iconName: '',
      iconMark: '',
      status: '',
      targetAmount: 0,
      progressLabel: '',
      targetDate: '',
      iconBgClass: '',
      iconTextClass: '',
      currencyTextClass: '',
      progressPercentage: 0,
      pendingPercentage: 0,
      showProgressbar: false,
      showAlert: false,
      hint: '',
      textFooter: '',
      amount: null,
      titleColor: 'primary',
      subTitleColor: 'muted',
      textColor: 'primary',
      variant: 'neutral'
    }
  )

  const progressWidth = computed(() => {
    return Math.min(props.progressPercentage, 100)
  })

  const currency = computed(() => financeStore.defaultCurrency)

  const amountRef = ref<HTMLElement | null>(null)
  const targetRef = ref<HTMLElement | null>(null)

  const isSmallAmount = ref(false)
  const isSmallTarget = ref(false)

  let amountObserver: ResizeObserver
  let targetObserver: ResizeObserver

  onMounted(async () => {
    await nextTick()

    if (amountRef.value) {
      amountObserver = new ResizeObserver(entries => {
        for (const entry of entries) {
          isSmallAmount.value = entry.contentRect.width < 300
        }
      })
      amountObserver.observe(amountRef.value)
    }

    if (targetRef.value) {
      targetObserver = new ResizeObserver(entries => {
        for (const entry of entries) {
          isSmallTarget.value = entry.contentRect.width < 250
        }
      })
      targetObserver.observe(targetRef.value)
    }
  })

  onUnmounted(() => {
    amountObserver?.disconnect()
    targetObserver?.disconnect()
  })

  const displayAmount = computed(() => {
    if (props.amount == null) return ''
    return isSmallAmount.value
      ? formatCompactCurrency(props.amount, currency.value)
      : formatCurrency(props.amount, currency.value)
  })

  const displayTargetAmount = computed(() => {
    if (!props.targetAmount || props.targetAmount <= 0) return ''
    return isSmallTarget.value
      ? formatCompactCurrency(props.targetAmount, currency.value)
      : formatCurrency(props.targetAmount, currency.value)
  })

  const variantStyles = {
    primary: {
      icon: 'bg-primary-900 text-primary-100',
      currency: 'text-primary-700 dark:text-primary-300',
      alert: 'text-primary-700 dark:text-primary-300',
      bgAccent: 'text-primary-200',
      background: ''
    },
    secondary: {
      icon: 'bg-secondary-100 text-secondary-600 dark:bg-secondary-900/30 dark:text-secondary-300',
      currency: 'text-secondary-600 dark:text-secondary-400',
      alert: 'text-secondary-600 dark:text-secondary-400',
      bgAccent: 'text-secondary-200',
      background: ''
    },
    success: {
      icon: 'bg-green-100 text-green-600 dark:bg-green-900/30 dark:text-green-400',
      currency: 'text-success-700 dark:text-success-400',
      alert: 'text-success-700 dark:text-success-400',
      bgAccent: 'text-green-200',
      background: ''
    },
    warning: {
      icon: 'bg-amber-100 text-amber-600 dark:bg-amber-900/30 dark:text-amber-400',
      currency: 'text-amber-700 dark:text-amber-400',
      alert: 'text-amber-700 dark:text-amber-400',
      bgAccent: 'text-amber-200',
      background: ''
    },
    danger: {
      icon: 'bg-red-100 text-red-600 dark:bg-red-900/30 dark:text-red-400',
      currency: 'text-red-700 dark:text-red-400',
      alert: 'text-red-700 dark:text-red-400',
      bgAccent: 'text-red-200',
      background: ''
    },
    gold: {
      icon: 'bg-yellow-100 text-yellow-500 dark:bg-yellow-900/30 dark:text-yellow-400',
      currency: 'text-amber-700 dark:text-amber-400',
      alert: 'text-amber-700 dark:text-amber-400',
      bgAccent: 'text-yellow-200',
      background: ''
    },

    accent: {
      icon: 'text-yellow-300',
      currency: 'text-yellow-300',
      alert: 'text-yellow-500',
      bgAccent: 'text-primary-100',
      background: '!bg-primary-900'
    }
  }

  const progressFillColor = computed(() => {
    const map: Record<string, string> = {
      primary: 'var(--color-income)',
      secondary: 'var(--color-expense-fixed)',
      warning: 'var(--color-saving)',
      success: 'var(--color-success)',
      danger: 'var(--color-danger)',
      gold: 'var(--color-saving)',
      accent: 'var(--color-income)',
      neutral: 'var(--color-income)',
      custom: 'var(--color-income)'
    }
    return map[props.variant ?? 'neutral'] ?? 'var(--color-income)'
  })

  const styles = computed(() => {
    // 1. Buscamos el estilo base usando la prop 'variant' original
    const variantKey = props.variant as keyof typeof variantStyles
    const hasVariant = variantKey && variantStyles[variantKey]

    const baseStyles = hasVariant
      ? variantStyles[variantKey]
      : {
          icon: '',
          currency: 'text-neutral-400',
          alert: props.iconTextClass || 'text-neutral-400',
          bgAccent: props.iconTextClass || 'text-neutral-200',
          background: ''
        }

    // 2. Combinamos las clases manuales del icono para ver si deben dominar
    const customIconClasses = `${props.iconBgClass} ${props.iconTextClass}`.trim()

    return {
      ...baseStyles,
      // Si el usuario pasó clases de fondo o texto, las usa. Si no, usa el icono de la variante
      icon: customIconClasses ? customIconClasses : baseStyles.icon,
      // Conserva el comportamiento original para la moneda
      currency: props.currencyTextClass || baseStyles.currency
    }
  })
</script>
<template>
  <Card class="financial-progress-card" :class="styles.background">
    <div class="financial-progress-card__content">
      <!-- Header Section -->
      <div class="financial-progress-card__header">
        <div class="financial-progress-card__header-inner">
          <!-- Card Info -->
          <CardInfo
            level="h3"
            title-size="sm"
            weight="extrabold"
            :title-lines="titleLines"
            :title="title.toUpperCase()"
            :color="titleColor"
            :sub-title="subtitle"
            sub-title-size="xs"
            :sub-title-color="subTitleColor"
            :icon="iconName"
            :icon-variant="variant"
            :icon-bg-class="iconBgClass"
            :icon-text-class="iconTextClass"
            icon-size="md"
          >
            <template v-if="hint" #title-suffix>
              <InfoHint
                :text="hint"
                :label="`¿Qué es ${title}?`"
                :tone="variant === 'accent' ? 'on-dark' : 'default'"
              />
            </template>
          </CardInfo>
        </div>
      </div>

      <!-- Body Section -->
      <div
        v-if="amount != null && targetAmount === 0"
        ref="amountRef"
        class="financial-progress-card__amount"
      >
        <Heading :color="textColor" size="3xl" weight="bold">
          {{ displayAmount }}
        </Heading>

        <!-- alert -->
        <Text v-if="amount !== 0 && showAlert" size="sm" :class="styles.alert">
          Distribuye el
          <strong>{{ pendingPercentage }}%</strong>
          restante.
        </Text>

        <!-- progress bar -->

        <div v-if="showProgressbar" class="financial-progress-card__progress">
          <div class="financial-progress-card__track" style="background: var(--surface-3)">
            <div
              class="financial-progress-card__fill"
              :style="{ width: `${progressWidth}%`, background: progressFillColor }"
            />
          </div>
          <Text size="sm">
            {{ progressLabel }}
            <span class="financial-progress-card__percentage">{{ progressPercentage }}%</span>
          </Text>
        </div>
      </div>

      <div
        v-else-if="targetAmount && targetAmount > 0"
        ref="targetRef"
        class="financial-progress-card__target"
      >
        <!-- header progreso -->
        <div class="financial-progress-card__target-header">
          <Text size="sm">
            {{ progressLabel }}
            <span class="financial-progress-card__muted">({{ progressPercentage }}%)</span>
          </Text>

          <Text size="sm" weight="semibold">
            {{ displayTargetAmount }}
          </Text>
        </div>

        <!-- progress bar -->
        <div
          v-if="showProgressbar"
          class="financial-progress-card__track"
          style="background: var(--surface-3)"
        >
          <div
            class="financial-progress-card__fill"
            :style="{ width: `${progressWidth}%`, background: progressFillColor }"
          />
        </div>

        <!-- fecha -->
        <Text v-if="targetDate" size="xs">
          Fecha: {{ DateUtils.formatDate(targetDate, 'numeric') }}
        </Text>
      </div>

      <!-- footer opcional -->
      <div class="financial-progress-card__footer">
        <Text size="sm" color="muted" class="financial-progress-card__footer-text">
          {{ textFooter }}
        </Text>
      </div>

      <slot name="body" />
    </div>

    <!-- Icon Background -->
    <div
      class="financial-progress-card__bg-icon"
      :class="{ 'financial-progress-card__bg-icon--accent': variant === 'accent' }"
    >
      <Icon
        :name="iconName || iconMark"
        :class="styles.bgAccent"
        variant="outlined"
        class-name="!text-[150px]"
      />
    </div>
  </Card>
</template>

<style scoped lang="postcss">
  .financial-progress-card {
    @apply relative flex h-auto w-full flex-col space-y-2 overflow-hidden rounded-md;
  }

  .financial-progress-card__content {
    @apply relative z-10 flex h-full flex-col;
  }

  .financial-progress-card__header,
  .financial-progress-card__header-inner {
    @apply flex min-w-0 items-center gap-2;
  }

  .financial-progress-card__amount {
    @apply flex min-h-10 flex-col items-start justify-center pt-6;
  }

  .financial-progress-card__progress {
    @apply flex w-full flex-col items-end gap-2;
  }

  .financial-progress-card__track {
    @apply h-1.5 w-full overflow-hidden rounded-full;
  }

  .financial-progress-card__fill {
    @apply h-full rounded-full transition-all duration-700;
  }

  .financial-progress-card__percentage {
    @apply text-right text-slate-600 dark:text-slate-400;
  }

  .financial-progress-card__muted {
    @apply text-slate-600 dark:text-slate-400;
  }

  .financial-progress-card__target {
    @apply mt-4 flex flex-col gap-2;
  }

  .financial-progress-card__target-header {
    @apply flex items-center justify-between gap-2;
  }

  .financial-progress-card__footer {
    @apply mt-auto;
  }

  .financial-progress-card__footer-text {
    @apply truncate;
  }

  /* El icono ya usa el tono -200 (pastel): en claro necesita opacidad alta para notarse; en oscuro es más tenue para no restar contraste al texto que cubre */
  .financial-progress-card__bg-icon {
    @apply pointer-events-none absolute -bottom-8 -right-8 opacity-60 dark:opacity-[0.06];
  }

  /* Las tarjetas oscuras de variante accent conservan su marca de agua visible */
  .financial-progress-card__bg-icon--accent {
    @apply dark:opacity-20;
  }
</style>
