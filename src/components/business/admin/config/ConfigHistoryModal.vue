<script setup lang="ts">
  import AlertBanner from '@/components/atoms/alert-banner/AlertBanner.vue'
  import Badge from '@/components/atoms/badge/Badge.vue'
  import type { BadgeVariant } from '@/components/atoms/badge/types/badge.types'
  import Button from '@/components/atoms/button/Button.vue'
  import EmptyState from '@/components/atoms/empty-state/EmptyState.vue'
  import ModalWizard from '@/components/organisms/modal-wizard/ModalWizard.vue'
  import { useAdminApplication } from '@/composables/application/useAdminApplication'
  import { useTimezone } from '@/composables/useTimezone'
  import type { SystemConfigChangeType, SystemConfigHistoryEntry } from '~/types/domain'
  import { CONFIG_TYPE_LABELS, shortenConfigValue } from '~/utils/system-config'

  import type { ConfigHistoryModalProps } from './types/config-history.types'

  const props = defineProps<ConfigHistoryModalProps>()
  const emit = defineEmits<{ 'update:show': [value: boolean] }>()

  const LIMIT = 8

  const { fetchConfigHistory } = useAdminApplication()
  const { formatDateTime } = useTimezone()

  const entries = ref<SystemConfigHistoryEntry[]>([])
  const total = ref(0)
  const page = ref(1)
  const isLoading = ref(false)
  const errorMessage = ref('')

  const totalPages = computed(() => Math.max(1, Math.ceil(total.value / LIMIT)))

  const CHANGE_LABELS: Record<SystemConfigChangeType, string> = {
    created: 'Creada',
    updated: 'Actualizada',
    deleted: 'Borrada'
  }
  const CHANGE_VARIANTS: Record<SystemConfigChangeType, BadgeVariant> = {
    created: 'success',
    updated: 'info',
    deleted: 'danger'
  }

  const typeLabel = (type: string | null) =>
    type ? (CONFIG_TYPE_LABELS[type as keyof typeof CONFIG_TYPE_LABELS] ?? type) : null

  const typeChange = (entry: SystemConfigHistoryEntry) =>
    entry.oldType && entry.newType && entry.oldType !== entry.newType
      ? `${typeLabel(entry.oldType)} → ${typeLabel(entry.newType)}`
      : null

  const shortAuthor = (id: string | null) => (id ? `${id.slice(0, 8)}…` : 'Sistema')

  const load = async (target = 1) => {
    if (!props.configKey) return
    isLoading.value = true
    errorMessage.value = ''
    const result = await fetchConfigHistory(props.configKey, target, LIMIT)
    isLoading.value = false
    if (result.success) {
      entries.value = result.entries
      total.value = result.total
      page.value = result.page
    } else {
      entries.value = []
      total.value = 0
      errorMessage.value = result.message ?? 'No se pudo cargar el historial.'
    }
  }

  watch(
    () => [props.show, props.configKey] as const,
    ([visible]) => {
      if (visible) load(1)
    },
    { immediate: true }
  )

  const close = () => emit('update:show', false)
</script>

<template>
  <ModalWizard :show="show" @update:show="close">
    <div class="config-history">
      <CardInfo
        title="Historial de cambios"
        :sub-title="configKey ?? ''"
        title-size="xl"
        weight="extrabold"
        level="h1"
        color="black"
        sub-title-size="xs"
        sub-title-color="muted"
        icon="history"
        icon-size="md"
        icon-variant="primary"
      />

      <AlertBanner v-if="errorMessage" variant="danger">{{ errorMessage }}</AlertBanner>

      <div v-if="isLoading" class="config-history__skeleton-list">
        <div v-for="n in 4" :key="n" class="config-history__skeleton-row" />
      </div>

      <EmptyState
        v-else-if="!errorMessage && entries.length === 0"
        size="sm"
        title="Sin cambios registrados"
        description="Esta variable todavía no tiene historial."
      />

      <ul v-else-if="entries.length" class="config-history__list">
        <li v-for="entry in entries" :key="entry.id" class="config-history__item">
          <div class="config-history__item-head">
            <Badge :variant="CHANGE_VARIANTS[entry.changeType]" size="xs">
              {{ CHANGE_LABELS[entry.changeType] }}
            </Badge>
            <span class="config-history__date">{{ formatDateTime(entry.changedAt) }}</span>
          </div>
          <div class="config-history__values">
            <span class="config-history__value" :title="entry.oldValue ?? ''">
              {{ shortenConfigValue(entry.oldValue) }}
            </span>
            <span class="material-symbols-outlined config-history__arrow">arrow_forward</span>
            <span class="config-history__value" :title="entry.newValue ?? ''">
              {{ shortenConfigValue(entry.newValue) }}
            </span>
          </div>
          <div class="config-history__meta">
            <span v-if="typeChange(entry)">Tipo: {{ typeChange(entry) }}</span>
            <span :title="entry.changedBy ?? ''">Por: {{ shortAuthor(entry.changedBy) }}</span>
          </div>
        </li>
      </ul>

      <div class="config-history__footer">
        <div v-if="totalPages > 1" class="config-history__pager">
          <Button
            variant="ghost"
            size="sm"
            icon="chevron_left"
            icon-only
            :disabled="page <= 1 || isLoading"
            @click="load(page - 1)"
          />
          <span class="config-history__page">Página {{ page }} de {{ totalPages }}</span>
          <Button
            variant="ghost"
            size="sm"
            icon="chevron_right"
            icon-only
            :disabled="page >= totalPages || isLoading"
            @click="load(page + 1)"
          />
        </div>
        <Button variant="ghost" size="sm" @click="close">Cerrar</Button>
      </div>
    </div>
  </ModalWizard>
</template>

<style scoped lang="postcss">
  .config-history {
    @apply flex w-full flex-col gap-4;
  }

  .config-history__skeleton-list {
    @apply flex flex-col gap-2;
  }

  .config-history__skeleton-row {
    @apply h-16 w-full animate-pulse rounded-xl bg-slate-100;
  }

  .config-history__list {
    @apply flex max-h-96 flex-col gap-2 overflow-y-auto;
  }

  .config-history__item {
    @apply flex flex-col gap-1.5 rounded-xl border border-neutral-200 p-3 dark:border-neutral-700;
  }

  .config-history__item-head {
    @apply flex items-center justify-between gap-2;
  }

  .config-history__date {
    @apply text-xs text-neutral-600 dark:text-neutral-400;
  }

  .config-history__values {
    @apply flex items-center gap-2 text-sm;
  }

  .config-history__value {
    @apply min-w-0 truncate rounded-md bg-neutral-100 px-2 py-0.5 font-mono text-xs text-neutral-800 dark:bg-neutral-700 dark:text-neutral-200;
  }

  .config-history__arrow {
    @apply text-base text-neutral-500;
  }

  .config-history__meta {
    @apply flex flex-wrap gap-x-4 text-xs text-neutral-600 dark:text-neutral-400;
  }

  .config-history__footer {
    @apply flex items-center justify-between gap-2;
  }

  .config-history__pager {
    @apply flex items-center gap-2;
  }

  .config-history__page {
    @apply text-xs text-neutral-600 dark:text-neutral-400;
  }
</style>
