<script setup lang="ts">
  import Button from '@/components/atoms/button/Button.vue'
  import Card from '@/components/atoms/card/Card.vue'
  import Heading from '@/components/atoms/typography/Heading.vue'
  import CardInfo from '@/components/molecules/card-info/CardInfo.vue'
  import ModalWizard from '@/components/organisms/modal-wizard/ModalWizard.vue'
  import { useLateContributionApplication } from '@/composables/application/useLateContributionApplication'
  import { useFeedback } from '@/composables/useFeedBack'
  import { formatCurrency } from '@/utils/currency'

  import type { LateSavingsProps } from './types/late-savings.types'

  const props = defineProps<LateSavingsProps>()
  const emit = defineEmits<{ done: [] }>()

  const { registerLateContribution } = useLateContributionApplication()
  const { success: notifyOk, error: notifyError } = useFeedback()

  const selected = ref<LateSavingsProps['savings'][number] | null>(null)
  const isSaving = ref(false)

  const confirm = async () => {
    if (!selected.value || isSaving.value) return
    isSaving.value = true
    const { success, message } = await registerLateContribution(selected.value.id)
    isSaving.value = false
    selected.value = null
    if (success) notifyOk('Aporte registrado')
    else notifyError('No se pudo guardar', message)
    emit('done')
  }
</script>

<template>
  <Card class="late-savings">
    <Heading level="h2" size="lg" weight="bold">Ahorro pendiente de meses anteriores</Heading>
    <ul class="late-savings__list">
      <li v-for="saving in props.savings" :key="saving.id" class="late-savings__row">
        <div>
          <p class="late-savings__title">
            {{ saving.month }} {{ saving.year }} · {{ formatCurrency(saving.amount, currency) }}
          </p>
          <p class="late-savings__hint">Aún no aportas este ahorro.</p>
        </div>
        <Button size="sm" variant="primary" @click="selected = saving">Registrar aporte</Button>
      </li>
    </ul>

    <ModalWizard :show="!!selected" :protect-unsaved="false" :on-close="() => (selected = null)">
      <div v-if="selected" class="late-savings__modal">
        <CardInfo
          title="¿Ya hiciste este aporte?"
          title-size="xl"
          weight="extrabold"
          level="h1"
          color="black"
          icon="savings"
          icon-size="md"
          icon-variant="warning"
        />
        <p class="late-savings__hint">
          Vas a registrar {{ formatCurrency(selected.amount, currency) }} de
          {{ selected.month.toLowerCase() }} con fecha de hoy. Tu Disponible de este mes no cambia.
        </p>
        <div class="late-savings__actions">
          <Button type="button" variant="ghost" size="sm" @click="selected = null">Cancelar</Button>
          <Button type="button" variant="primary" size="sm" :loading="isSaving" @click="confirm">
            Registrar aporte
          </Button>
        </div>
      </div>
    </ModalWizard>
  </Card>
</template>

<style scoped lang="postcss">
  .late-savings {
    @apply flex flex-col gap-4 p-6;
  }
  .late-savings__list {
    @apply flex flex-col divide-y divide-neutral-200 dark:divide-neutral-700;
  }
  .late-savings__row {
    @apply flex flex-wrap items-center justify-between gap-3 py-3;
  }
  .late-savings__title {
    @apply text-sm font-semibold capitalize text-neutral-900 dark:text-white;
  }
  .late-savings__hint {
    @apply text-sm text-neutral-600 dark:text-neutral-300;
  }
  .late-savings__modal {
    @apply flex flex-col gap-6;
  }
  .late-savings__actions {
    @apply flex justify-end gap-2;
  }
</style>
