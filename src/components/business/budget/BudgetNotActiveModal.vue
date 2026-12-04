<script setup lang="ts">
  import Button from '@/components/atoms/button/Button.vue'
  import CardInfo from '@/components/molecules/card-info/CardInfo.vue'
  import ModalWizard from '@/components/organisms/modal-wizard/ModalWizard.vue'

  import type { BudgetNotActiveModalProps } from './types/budget-not-active-modal.types'

  defineProps<BudgetNotActiveModalProps>()

  const emit = defineEmits<{
    close: []
    goToBudget: []
  }>()
</script>

<template>
  <ModalWizard :show="show" :protect-unsaved="false" :on-close="() => emit('close')">
    <div class="budget-not-active-modal">
      <CardInfo
        title="No puedes hacer cambios en este presupuesto"
        title-size="xl"
        weight="extrabold"
        level="h1"
        color="black"
        icon="event_busy"
        icon-size="md"
        icon-variant="warning"
      />
      <p class="budget-not-active-modal__body">
        Este presupuesto está cerrado o vencido, así que no puedes crear ni editar gastos,
        transacciones ni ahorros en él. Crea o renueva el del mes actual desde Presupuesto para
        seguir registrando.
      </p>
      <div class="budget-not-active-modal__actions">
        <Button type="button" variant="ghost" size="sm" @click="emit('close')">Entendido</Button>
        <Button type="button" variant="primary" size="sm" @click="emit('goToBudget')">
          Ir a Presupuesto
        </Button>
      </div>
    </div>
  </ModalWizard>
</template>

<style scoped lang="postcss">
  .budget-not-active-modal {
    @apply flex flex-col gap-6;
  }
  .budget-not-active-modal__body {
    @apply text-sm text-neutral-600 dark:text-neutral-300;
  }
  .budget-not-active-modal__actions {
    @apply flex justify-end gap-2;
  }
</style>
