<script setup lang="ts">
  import { computed, ref } from 'vue'

  import { useLegalApplication } from '@/composables/application/useLegalApplication'
  import { parseConsentTemplate } from '@/utils/consent-template'
  import { CONSENT_TEXTS } from '~/common/constants/consent-texts'

  import type { SignupConsentsProps } from './types/signup-consents.types'

  const props = withDefaults(defineProps<SignupConsentsProps>(), { id: 'signup-consents' })

  // Both checkboxes start unchecked and are never remembered between loads
  const dataProcessing = defineModel<boolean>('dataProcessing', { default: false })
  const adultAndTerms = defineModel<boolean>('adultAndTerms', { default: false })

  const {
    legalInfo,
    missingLegalInfo,
    legalUsingDefaults,
    dataProcessingVersion,
    adultAndTermsVersion,
    signupConsentsReady
  } = useLegalApplication()

  const dataTouched = ref(false)
  const termsTouched = ref(false)

  const noticeSegments = parseConsentTemplate(CONSENT_TEXTS.notice)
  const dataSegments = parseConsentTemplate(CONSENT_TEXTS.dataProcessing)
  const termsSegments = parseConsentTemplate(CONSENT_TEXTS.adultAndTerms)

  const resolveToken = (token: string, version: string): string => {
    if (token === 'controller') return legalInfo.value.controllerName
    if (token === 'contactEmail') return legalInfo.value.contactEmail
    if (token === 'version') return version
    return ''
  }

  const bothChecked = computed(() => dataProcessing.value && adultAndTerms.value)
  const dataInvalid = computed(() => dataTouched.value && !dataProcessing.value)
  const termsInvalid = computed(() => termsTouched.value && !adultAndTerms.value)

  onMounted(() => {
    // Visible but safe failure: the form stays blocked and the developer is told what is missing
    if (import.meta.dev && missingLegalInfo.value.length) {
      console.warn('[SignupConsents] Faltan variables públicas legales:', missingLegalInfo.value)
    }
  })
</script>

<template>
  <div class="signup-consents">
    <p v-if="!signupConsentsReady" class="signup-consents__unavailable" role="alert">
      {{ CONSENT_TEXTS.unavailable }}
    </p>

    <template v-else>
      <p v-if="legalUsingDefaults" class="signup-consents__test-banner" role="status">
        {{ CONSENT_TEXTS.testEnvironment }}
      </p>

      <p class="signup-consents__notice">
        <template v-for="(segment, index) in noticeSegments" :key="index">
          <template v-if="segment.type === 'text'">{{ segment.value }}</template>
          <template v-else>{{ resolveToken(segment.value, '') }}</template>
        </template>
      </p>

      <div class="signup-consents__item" :class="{ 'signup-consents__item--invalid': dataInvalid }">
        <input
          :id="`${props.id}-data`"
          v-model="dataProcessing"
          type="checkbox"
          class="signup-consents__input"
          autocomplete="off"
          :aria-invalid="dataInvalid"
          :aria-describedby="dataInvalid ? `${props.id}-data-error` : undefined"
          @blur="dataTouched = true"
        />
        <label :for="`${props.id}-data`" class="signup-consents__label">
          <template v-for="(segment, index) in dataSegments" :key="index">
            <template v-if="segment.type === 'text'">{{ segment.value }}</template>
            <a
              v-else-if="segment.value === 'privacyLink'"
              :href="legalInfo.privacyUrl"
              target="_blank"
              rel="noopener noreferrer"
              class="signup-consents__link"
            >
              {{ CONSENT_TEXTS.privacyLinkLabel }}
            </a>
            <template v-else>{{ resolveToken(segment.value, dataProcessingVersion) }}</template>
          </template>
        </label>
      </div>
      <p
        v-if="dataInvalid"
        :id="`${props.id}-data-error`"
        class="signup-consents__error"
        role="alert"
      >
        {{ CONSENT_TEXTS.checkboxRequired }}
      </p>

      <div
        class="signup-consents__item"
        :class="{ 'signup-consents__item--invalid': termsInvalid }"
      >
        <input
          :id="`${props.id}-terms`"
          v-model="adultAndTerms"
          type="checkbox"
          class="signup-consents__input"
          autocomplete="off"
          :aria-invalid="termsInvalid"
          :aria-describedby="termsInvalid ? `${props.id}-terms-error` : undefined"
          @blur="termsTouched = true"
        />
        <label :for="`${props.id}-terms`" class="signup-consents__label">
          <template v-for="(segment, index) in termsSegments" :key="index">
            <template v-if="segment.type === 'text'">{{ segment.value }}</template>
            <a
              v-else-if="segment.value === 'termsLink'"
              :href="legalInfo.termsUrl"
              target="_blank"
              rel="noopener noreferrer"
              class="signup-consents__link"
            >
              {{ CONSENT_TEXTS.termsLinkLabel }}
            </a>
            <template v-else>{{ resolveToken(segment.value, adultAndTermsVersion) }}</template>
          </template>
        </label>
      </div>
      <p
        v-if="termsInvalid"
        :id="`${props.id}-terms-error`"
        class="signup-consents__error"
        role="alert"
      >
        {{ CONSENT_TEXTS.checkboxRequired }}
      </p>

      <p v-if="!bothChecked" class="signup-consents__hint">{{ CONSENT_TEXTS.hint }}</p>
    </template>
  </div>
</template>

<style scoped lang="postcss">
  .signup-consents {
    @apply flex flex-col gap-3;
  }

  .signup-consents__notice {
    @apply rounded-lg bg-neutral-50 p-3 text-xs leading-relaxed text-neutral-700;
    @apply dark:bg-neutral-800 dark:text-neutral-200;
  }

  .signup-consents__test-banner {
    @apply rounded-lg border border-warning-300 bg-warning-50 p-3 text-xs font-semibold text-warning-800;
    @apply dark:border-warning-700 dark:bg-warning-900/20 dark:text-warning-200;
  }

  .signup-consents__item {
    @apply flex items-start gap-3 rounded-lg border border-neutral-200 p-3 max-md:min-h-11;
    @apply dark:border-neutral-700;
  }

  .signup-consents__item--invalid {
    @apply border-danger-400 bg-danger-50;
    @apply dark:border-danger-600 dark:bg-danger-900/20;
  }

  .signup-consents__input {
    @apply mt-0.5 h-5 w-5 shrink-0 cursor-pointer rounded border-neutral-300 text-primary-700;
    @apply focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2;
    @apply dark:text-primary-400;
  }

  .signup-consents__label {
    @apply cursor-pointer text-xs leading-relaxed text-neutral-700;
    @apply dark:text-neutral-200;
  }

  .signup-consents__link {
    @apply font-semibold text-primary-700 underline underline-offset-2;
    @apply focus:outline-none focus:ring-2 focus:ring-primary-500;
    @apply dark:text-primary-400;
  }

  .signup-consents__error {
    @apply text-xs font-medium text-danger-700;
    @apply dark:text-danger-400;
  }

  .signup-consents__hint {
    @apply text-xs text-neutral-600;
    @apply dark:text-neutral-400;
  }

  .signup-consents__unavailable {
    @apply rounded-lg border border-danger-300 bg-danger-50 p-3 text-xs font-medium text-danger-700;
    @apply dark:border-danger-700 dark:bg-danger-900/20 dark:text-danger-300;
  }
</style>
