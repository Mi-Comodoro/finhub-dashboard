<script setup lang="ts">
  import { onMounted, ref } from 'vue'

  import AlertBanner from '@/components/atoms/alert-banner/AlertBanner.vue'
  import Badge from '@/components/atoms/badge/Badge.vue'
  import Button from '@/components/atoms/button/Button.vue'
  import EmptyState from '@/components/atoms/empty-state/EmptyState.vue'
  import Heading from '@/components/atoms/typography/Heading.vue'
  import Text from '@/components/atoms/typography/Text.vue'
  import ConfigForm from '@/components/business/admin/config/ConfigForm.vue'
  import ConfigHistoryModal from '@/components/business/admin/config/ConfigHistoryModal.vue'
  import ConfirmDeleteModal from '@/components/organisms/confirm-delete/ConfirmDeleteModal.vue'
  import ModalWizard from '@/components/organisms/modal-wizard/ModalWizard.vue'
  import { useAdminApplication } from '@/composables/application/useAdminApplication'
  import type { SystemConfigItem } from '@/types/domain'
  import {
    CONFIG_TYPE_LABELS,
    PROTECTED_CONFIG_REASON,
    shortenConfigValue
  } from '@/utils/system-config'

  definePageMeta({
    layout: 'dashboard',
    ssr: false,
    middleware: ['auth', 'admin'],
    title: 'Configuración del sistema',
    breadcrumb: 'Configuración'
  })

  const { configItems, isLoadingConfig, fetchConfig, deleteConfigItem } = useAdminApplication()

  const errorMessage = ref('')
  const showForm = ref(false)
  const formMode = ref<'create' | 'edit'>('create')
  const editingItem = ref<SystemConfigItem | null>(null)
  const historyKey = ref<string | null>(null)
  const showHistory = ref(false)
  const deletingKey = ref<string | null>(null)
  const showDelete = ref(false)

  const openCreate = () => {
    formMode.value = 'create'
    editingItem.value = null
    showForm.value = true
  }

  const openEdit = (item: SystemConfigItem) => {
    formMode.value = 'edit'
    editingItem.value = item
    showForm.value = true
  }

  const closeForm = () => {
    showForm.value = false
  }

  const handleSaved = () => {
    errorMessage.value = ''
    closeForm()
  }

  const openHistory = (key: string) => {
    historyKey.value = key
    showHistory.value = true
  }

  const askDelete = (item: SystemConfigItem) => {
    if (item.protected) return
    deletingKey.value = item.key
    showDelete.value = true
  }

  const confirmDelete = async () => {
    if (!deletingKey.value) return
    const { success, message } = await deleteConfigItem(deletingKey.value)
    errorMessage.value = success ? '' : (message ?? 'No se pudo borrar la variable.')
    deletingKey.value = null
  }

  const loadConfig = async () => {
    errorMessage.value = ''
    const { success, message } = await fetchConfig()
    if (!success) errorMessage.value = message ?? 'No se pudo cargar la configuración.'
  }

  onMounted(() => {
    loadConfig()
  })
</script>

<template>
  <div class="config-page">
    <div class="config-page__header">
      <div class="config-page__title">
        <Heading level="h1" size="2xl" weight="extrabold">Configuración del sistema</Heading>
        <Text size="xs" color="muted">
          Variables configurables que controlan el comportamiento de la plataforma
        </Text>
      </div>
      <Button variant="primary" size="sm" icon="add" @click="openCreate">Nueva variable</Button>
    </div>

    <AlertBanner v-if="errorMessage" variant="danger">{{ errorMessage }}</AlertBanner>

    <div class="config-page__card">
      <div v-if="isLoadingConfig" class="config-page__skeleton-list">
        <div v-for="n in 7" :key="n" class="config-page__skeleton-row" />
      </div>

      <EmptyState
        v-else-if="configItems.length === 0"
        title="Aún no hay variables"
        description="Crea la primera variable de configuración para controlar la plataforma."
      >
        <Button variant="primary" size="sm" icon="add" @click="openCreate">Nueva variable</Button>
      </EmptyState>

      <div v-else class="config-page__scroll">
        <table class="config-page__table">
          <thead>
            <tr>
              <th class="config-page__th">Variable</th>
              <th class="config-page__th">Tipo</th>
              <th class="config-page__th">Valor</th>
              <th class="config-page__th">Descripción</th>
              <th class="config-page__th config-page__th--action">Acciones</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="item in configItems" :key="item.key" class="config-page__row">
              <td class="config-page__td config-page__td--key">
                <div class="config-page__key-cell">
                  <span class="config-page__key-badge">{{ item.key }}</span>
                  <Badge v-if="item.protected" variant="warning" size="xs">Protegida</Badge>
                </div>
              </td>
              <td class="config-page__td">
                <Badge variant="outline" size="xs">{{ CONFIG_TYPE_LABELS[item.type] }}</Badge>
              </td>
              <td class="config-page__td">
                <Badge
                  v-if="item.type === 'boolean'"
                  :variant="item.value === 'true' ? 'success' : 'default'"
                  size="xs"
                >
                  {{ item.value === 'true' ? 'Activada' : 'Desactivada' }}
                </Badge>
                <span
                  v-else
                  class="config-page__value"
                  :class="{ 'config-page__value--mono': item.type === 'json' }"
                  :title="item.value"
                >
                  {{ shortenConfigValue(item.value, 80) }}
                </span>
              </td>
              <td class="config-page__td config-page__td--desc">
                <Text size="xs" color="muted">{{ item.description ?? '—' }}</Text>
              </td>
              <td class="config-page__td config-page__td--action">
                <div class="config-page__action-group">
                  <button
                    class="config-page__btn config-page__btn--edit"
                    type="button"
                    aria-label="Ver historial"
                    title="Ver historial"
                    @click="openHistory(item.key)"
                  >
                    <span class="material-symbols-outlined">history</span>
                  </button>
                  <button
                    class="config-page__btn config-page__btn--edit"
                    type="button"
                    aria-label="Editar variable"
                    title="Editar variable"
                    @click="openEdit(item)"
                  >
                    <span class="material-symbols-outlined">edit</span>
                  </button>
                  <button
                    class="config-page__btn config-page__btn--delete"
                    type="button"
                    :disabled="item.protected"
                    :aria-label="item.protected ? PROTECTED_CONFIG_REASON : 'Borrar variable'"
                    :title="item.protected ? PROTECTED_CONFIG_REASON : 'Borrar variable'"
                    @click="askDelete(item)"
                  >
                    <span class="material-symbols-outlined">delete</span>
                  </button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <ModalWizard v-model:show="showForm">
      <ConfigForm :mode="formMode" :item="editingItem" @success="handleSaved" @close="closeForm" />
    </ModalWizard>

    <ConfigHistoryModal v-model:show="showHistory" :config-key="historyKey" />

    <ConfirmDeleteModal
      v-model:show="showDelete"
      :title="`¿Borrar la variable ${deletingKey ?? ''}?`"
      description="Se elimina la variable, pero su historial de cambios se conserva. Esta acción no se puede deshacer."
      @confirm="confirmDelete"
      @cancel="deletingKey = null"
    />
  </div>
</template>

<style scoped lang="postcss">
  .config-page {
    @apply flex flex-col gap-4 px-4 py-2;
  }

  .config-page__header {
    @apply flex flex-wrap items-start justify-between gap-3;
  }

  .config-page__title {
    @apply flex flex-col gap-1;
  }

  .config-page__card {
    @apply rounded-xl border border-neutral-200 bg-white dark:border-neutral-700 dark:bg-neutral-800;
  }

  .config-page__skeleton-list {
    @apply flex flex-col gap-2 p-5;
  }

  .config-page__skeleton-row {
    @apply h-10 w-full animate-pulse rounded-xl bg-slate-100;
  }

  .config-page__scroll {
    @apply overflow-x-auto;
  }

  .config-page__table {
    @apply w-full border-collapse;
  }

  .config-page__th {
    @apply border-b border-neutral-200 bg-neutral-50 px-5 py-3 text-left text-xs font-semibold uppercase tracking-wide text-neutral-600 dark:border-neutral-700 dark:bg-neutral-700 dark:text-neutral-400;
  }

  .config-page__th--action {
    @apply w-36 text-center;
  }

  .config-page__row {
    @apply border-b border-neutral-100 transition-colors last:border-0 hover:bg-neutral-50 dark:border-neutral-700 dark:hover:bg-neutral-700;
  }

  .config-page__td {
    @apply px-5 py-3 text-sm text-neutral-800 dark:text-neutral-200;
  }

  .config-page__td--key {
    @apply w-64;
  }

  .config-page__td--desc {
    @apply max-w-xs;
  }

  .config-page__td--action {
    @apply text-center;
  }

  .config-page__key-cell {
    @apply flex flex-wrap items-center gap-2;
  }

  .config-page__key-badge {
    @apply rounded-md bg-neutral-100 px-2 py-0.5 font-mono text-xs text-neutral-700 dark:bg-neutral-700 dark:text-neutral-300;
  }

  .config-page__value {
    @apply break-all font-medium;
  }

  .config-page__value--mono {
    @apply font-mono text-xs;
  }

  .config-page__action-group {
    @apply flex items-center justify-center gap-1;
  }

  .config-page__btn {
    @apply flex items-center justify-center rounded-lg p-1.5 transition-colors;
  }

  .config-page__btn .material-symbols-outlined {
    @apply text-base;
  }

  .config-page__btn--edit {
    @apply text-neutral-600 hover:bg-neutral-100 hover:text-neutral-700 dark:text-neutral-400 dark:hover:bg-neutral-700 dark:hover:text-neutral-200;
  }

  .config-page__btn--delete {
    @apply text-danger-500 hover:bg-danger-50 disabled:cursor-not-allowed disabled:text-neutral-300 disabled:hover:bg-transparent dark:hover:bg-danger-900 dark:disabled:text-neutral-600;
  }
</style>
