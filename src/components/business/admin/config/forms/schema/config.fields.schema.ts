import type { FormSchema } from '~/components/organisms/forms/Form.vue'
import {
  CONFIG_DESCRIPTION_MAX_LENGTH,
  CONFIG_KEY_ERROR,
  CONFIG_KEY_PATTERN,
  CONFIG_TYPE_OPTIONS,
  CONFIG_VALUE_MAX_LENGTH,
  validateConfigValue
} from '~/utils/system-config'

interface ConfigSchemaOptions {
  mode: 'create' | 'edit'
  /** Las variables protegidas no cambian de tipo */
  isProtected?: boolean
}

// Un campo de valor por tipo: Form valida cada uno con las reglas del servidor
export const configFieldsSchema = ({
  mode,
  isProtected = false
}: ConfigSchemaOptions): FormSchema => {
  const isType = (type: string) => (form: Record<string, unknown>) => form.type === type
  const showType = mode === 'create' || !isProtected

  return {
    fields: {
      ...(mode === 'create'
        ? {
            key: {
              type: 'text' as const,
              label: 'Clave',
              placeholder: 'ej. maintenance_banner',
              hint: 'De 3 a 64 caracteres: minúsculas, números, _ . -',
              maxlength: 64,
              required: true,
              pattern: CONFIG_KEY_PATTERN,
              errorMessage: CONFIG_KEY_ERROR
            }
          }
        : {}),
      ...(showType
        ? {
            type: {
              type: 'select' as const,
              label: 'Tipo',
              options: CONFIG_TYPE_OPTIONS,
              required: true
            }
          }
        : {}),
      valueString: {
        type: 'text',
        label: 'Valor',
        placeholder: 'Texto de la variable',
        maxlength: CONFIG_VALUE_MAX_LENGTH,
        visibleWhen: isType('string'),
        validate: value => validateConfigValue('string', String(value ?? ''))
      },
      valueNumber: {
        type: 'text',
        label: 'Valor',
        placeholder: 'Ej. 14 o 0.5',
        hint: 'Número, con punto decimal si hace falta',
        visibleWhen: isType('number'),
        validate: value => validateConfigValue('number', String(value ?? ''))
      },
      valueBoolean: {
        type: 'switch',
        label: 'Activada',
        visibleWhen: isType('boolean')
      },
      valueJson: {
        type: 'textarea',
        label: 'Valor (JSON)',
        placeholder: '{ "clave": "valor" }',
        maxlength: CONFIG_VALUE_MAX_LENGTH,
        visibleWhen: isType('json'),
        validate: value => validateConfigValue('json', String(value ?? ''))
      },
      description: {
        type: 'text',
        label: 'Descripción (opcional)',
        placeholder: 'Para qué sirve esta variable',
        maxlength: CONFIG_DESCRIPTION_MAX_LENGTH
      }
    },
    layout: [
      {
        type: 'row',
        fields: [
          ...(mode === 'create' ? ['key'] : []),
          ...(showType ? ['type'] : []),
          'valueString',
          'valueNumber',
          'valueBoolean',
          'valueJson',
          'description'
        ]
      }
    ]
  }
}
