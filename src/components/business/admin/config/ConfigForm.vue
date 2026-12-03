<script setup lang="ts">
  import AlertBanner from '@/components/atoms/alert-banner/AlertBanner.vue'
  import Button from '@/components/atoms/button/Button.vue'
  import Form from '@/components/organisms/forms/Form.vue'
  import { useAdminApplication } from '@/composables/application/useAdminApplication'
  import { useSubmitLock } from '@/composables/useSubmitLock'
  import type { SystemConfigType } from '~/types/domain'
  import { toEditableValue } from '~/utils/system-config'

  import { configFieldsSchema } from './forms/schema/config.fields.schema'
  import type { ConfigFormProps } from './types/config-form.types'

  const props = withDefaults(defineProps<ConfigFormProps>(), { item: null })
  const emit = defineEmits<{ success: []; close: [] }>()

  const { createConfigItem, updateConfigItem } = useAdminApplication()

  const isEdit = computed(() => props.mode === 'edit' && !!props.item)
  const formSchema = computed(() =>
    configFieldsSchema({ mode: props.mode, isProtected: props.item?.protected })
  )

  // Un valor inicial por campo de tipo: al cambiar el tipo el campo ya viene cargado
  const initialData = computed<Record<string, unknown>>(() => {
    const item = props.item
    if (!isEdit.value || !item) return { type: 'string', valueBoolean: false }
    return {
      type: item.type,
      valueString: item.type === 'string' ? item.value : '',
      valueNumber: item.type === 'number' ? item.value : '',
      valueBoolean: item.type === 'boolean' ? item.value === 'true' : false,
      valueJson: item.type === 'json' ? toEditableValue('json', item.value) : '',
      description: item.description ?? ''
    }
  })

  const errorMessage = ref('')
  const isSaving = ref(false)

  const valueFor = (type: SystemConfigType, data: Record<string, unknown>) => {
    switch (type) {
      case 'number':
        return String(data.valueNumber ?? '').trim()
      case 'boolean':
        return data.valueBoolean ? 'true' : 'false'
      case 'json':
        return String(data.valueJson ?? '').trim()
      default:
        return String(data.valueString ?? '')
    }
  }

  const handleSubmit = async (data: Record<string, unknown>) => {
    errorMessage.value = ''
    isSaving.value = true
    const type = (data.type ?? props.item?.type ?? 'string') as SystemConfigType
    const value = valueFor(type, data)
    const description = String(data.description ?? '').trim()

    const result =
      isEdit.value && props.item
        ? await updateConfigItem(
            props.item.key,
            value,
            type !== props.item.type ? type : undefined,
            description !== (props.item.description ?? '') ? description : undefined
          )
        : await createConfigItem({
            key: String(data.key ?? '').trim(),
            type,
            value,
            ...(description ? { description } : {})
          })
    isSaving.value = false

    if (result.success) emit('success')
    else errorMessage.value = result.message ?? 'No se pudo guardar la variable.'
  }

  const submitOnce = useSubmitLock(handleSubmit)
</script>

<template>
  <div class="config-form">
    <CardInfo
      :title="isEdit ? 'Editar variable' : 'Nueva variable'"
      :sub-title="
        isEdit ? `Cambia el valor de ${item?.key}.` : 'Crea una variable de configuración.'
      "
      title-size="xl"
      weight="extrabold"
      level="h1"
      color="black"
      sub-title-size="xs"
      sub-title-color="muted"
      icon="tune"
      icon-size="md"
      icon-variant="primary"
    />

    <AlertBanner v-if="errorMessage" variant="danger">{{ errorMessage }}</AlertBanner>

    <Form :schema="formSchema" :model-value="initialData" @submit="submitOnce">
      <template #actions>
        <div class="config-form__actions">
          <Button type="button" variant="ghost" size="sm" @click.stop="emit('close')">
            Cancelar
          </Button>
          <Button type="submit" variant="primary" size="sm" :loading="isSaving">
            {{ isEdit ? 'Guardar cambios' : 'Crear variable' }}
          </Button>
        </div>
      </template>
    </Form>
  </div>
</template>

<style scoped lang="postcss">
  .config-form {
    @apply flex w-full flex-col gap-4;
  }

  .config-form__actions {
    @apply flex justify-end gap-2;
  }
</style>
