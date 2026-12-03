import type { SystemConfigItem } from '~/types/domain'

export interface ConfigFormProps {
  mode: 'create' | 'edit'
  /** Variable que se edita (solo en modo edición) */
  item?: SystemConfigItem | null
}
