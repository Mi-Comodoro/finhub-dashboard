<script setup lang="ts">
  import Form from '@/components/organisms/forms/Form.vue'
  import { useBudgetActions } from '@/composables/application/useBudgetActions'
  import { useFeedback } from '@/composables/useFeedBack'
  import { useSubmitLock } from '@/composables/useSubmitLock'
  import { getNextBudgetMonth } from '@/utils/budget-editable'
  import { replaceUnderscoresWithSpaces } from '@/utils/strings'

  import { budgetCloneFieldsSchema } from './schema/budget-clone.fields.schema'

  interface Props {
    sourceBudgetId?: string
    sourceBudgetName?: string
    sourceBudgetMonth?: string
    sourceBudgetYear?: number
  }

  const props = withDefaults(defineProps<Props>(), {
    sourceBudgetId: '',
    sourceBudgetName: '',
    sourceBudgetMonth: '',
    sourceBudgetYear: undefined
  })
  const emit = defineEmits(['onClose', 'onSuccess'])

  // Opciones de mes y año
  const monthOptions = computed(() => [
    { label: 'Enero', value: 1 },
    { label: 'Febrero', value: 2 },
    { label: 'Marzo', value: 3 },
    { label: 'Abril', value: 4 },
    { label: 'Mayo', value: 5 },
    { label: 'Junio', value: 6 },
    { label: 'Julio', value: 7 },
    { label: 'Agosto', value: 8 },
    { label: 'Septiembre', value: 9 },
    { label: 'Octubre', value: 10 },
    { label: 'Noviembre', value: 11 },
    { label: 'Diciembre', value: 12 }
  ])

  // The destination is always the month after the source budget's (December -> January next year)
  const nextMonth = computed(() =>
    getNextBudgetMonth({ month: props.sourceBudgetMonth, year: props.sourceBudgetYear })
  )

  const targetMonthOptions = computed(() =>
    nextMonth.value
      ? monthOptions.value.filter(option => option.value === nextMonth.value?.month)
      : monthOptions.value
  )

  const yearOptions = computed(() => {
    if (nextMonth.value) {
      return [{ label: String(nextMonth.value.year), value: nextMonth.value.year }]
    }
    const currentYear = new Date().getFullYear()
    return [
      { label: String(currentYear), value: currentYear },
      { label: String(currentYear + 1), value: currentYear + 1 },
      { label: String(currentYear + 2), value: currentYear + 2 }
    ]
  })

  const formModel = ref<Record<string, unknown>>({
    month: nextMonth.value?.month,
    year: nextMonth.value?.year
  })

  // Schema
  const cloneSchema = computed(() =>
    budgetCloneFieldsSchema(targetMonthOptions.value, yearOptions.value)
  )

  // Submit handler
  const handleSubmit = async (data: { month: number; year: number }) => {
    const { handleClone } = useBudgetActions()
    const { error: errorToast } = useFeedback()

    const { success, message } = await handleClone(
      props.sourceBudgetId,
      Number(data.month),
      Number(data.year)
    )

    if (success) {
      emit('onSuccess')
      emit('onClose')
    } else {
      errorToast(
        'No pudimos duplicar el presupuesto',
        message ?? 'Inténtalo de nuevo en unos minutos.'
      )
    }
  }

  const submitOnce = useSubmitLock(handleSubmit)
</script>

<template>
  <div class="budget-clone-form">
    <CardInfo
      title="Duplicar presupuesto"
      title-size="xl"
      weight="extrabold"
      level="h1"
      color="black"
      :sub-title="`Se copiará la configuración de '${replaceUnderscoresWithSpaces(sourceBudgetName)}' al nuevo período`"
      sub-title-size="sm"
      sub-title-color="muted"
      icon="content_copy"
      icon-variant="primary"
      icon-size="md"
    />

    <div class="budget-clone-form__body">
      <Form v-model="formModel" :schema="cloneSchema" @submit="submitOnce">
        <template #actions>
          <div class="budget-clone-form__actions">
            <Button type="button" variant="ghost" size="sm" @click="emit('onClose')">
              Cancelar
            </Button>
            <Button type="submit" variant="primary" size="sm">Duplicar presupuesto</Button>
          </div>
        </template>
      </Form>
    </div>
  </div>
</template>

<style scoped lang="postcss">
  .budget-clone-form {
    @apply flex h-full w-full flex-col gap-6;
  }
  .budget-clone-form__body {
    @apply w-full;
  }
  .budget-clone-form__actions {
    @apply flex justify-end gap-2;
  }
</style>
