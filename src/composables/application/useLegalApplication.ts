import type { FetchError } from 'ofetch'
import { computed } from 'vue'

import { useLegalApi } from '@/composables/api/useLegalApi'
import { useLegalStore } from '@/stores/legal.store'
import type { SignupConsentsPayload } from '@/types/legal.types'

// Business logic: authorization to process personal data (Ley 1581). The server decides whether
// accepting the policy is mandatory (LEGAL_CONSENT_REQUIRED); until it is, nothing changes in the UI.
export const useLegalApplication = () => {
  const legalApi = useLegalApi()
  const store = useLegalStore()

  const consentRequired = computed(() => store.consentRequired)
  const policyVersion = computed(() => store.policyVersion)
  const needsAcceptance = computed(() => store.needsAcceptance)
  const dataProcessingVersion = computed(() => store.dataProcessingVersion)
  const adultAndTermsVersion = computed(() => store.adultAndTermsVersion)

  // Public data of the data controller: loaded at deploy time (runtimeConfig.public), never in the repo
  const publicConfig = useRuntimeConfig().public
  const legalInfo = computed(() => ({
    controllerName: String(publicConfig.legalControllerName ?? '').trim(),
    contactEmail: String(publicConfig.legalContactEmail ?? '').trim(),
    privacyUrl: String(publicConfig.legalPrivacyUrl ?? '').trim(),
    termsUrl: String(publicConfig.legalTermsUrl ?? '').trim()
  }))
  // True while any of the 4 values comes from the test-environment default
  const legalUsingDefaults = computed(() => publicConfig.legalUsingDefaults === true)
  const missingLegalInfo = computed(() =>
    Object.entries(legalInfo.value)
      .filter(([, value]) => !value)
      .map(([key]) => key)
  )

  // The sign-up consents can be shown only with the controller data and the server versions
  const signupConsentsReady = computed(
    () =>
      missingLegalInfo.value.length === 0 &&
      !!store.dataProcessingVersion &&
      !!store.adultAndTermsVersion
  )

  // Fields the server expects when the account is created (never acceptedAt: the server sets the date)
  const buildSignupConsents = (): SignupConsentsPayload => ({
    ...(store.consentRequired ? { acceptedPolicyVersion: store.policyVersion } : {}),
    acceptedDataProcessing: true,
    dataProcessingVersion: store.dataProcessingVersion,
    acceptedAdultAndTerms: true,
    adultAndTermsVersion: store.adultAndTermsVersion
  })

  // Public: used by the login and signup screens
  const loadVersions = async () => {
    try {
      const { success, result } = await legalApi.getVersions()
      if (success && result) store.setVersions(result)
      return { success }
    } catch {
      // Never block the login screen because of this
      return { success: false }
    }
  }

  // Authenticated: does this person still have to accept the current version?
  const loadConsentStatus = async () => {
    try {
      store.setLoading(true)
      const { success, result } = await legalApi.getConsent()
      if (success && result) {
        store.setVersions(result)
        store.setNeedsAcceptance(result.needsAcceptance)
      }
      return { success }
    } catch {
      return { success: false }
    } finally {
      store.setLoading(false)
    }
  }

  const acceptPolicy = async () => {
    try {
      store.setLoading(true)
      const { success, result } = await legalApi.acceptConsent(store.policyVersion)
      if (success && result) store.setNeedsAcceptance(result.needsAcceptance)
      return { success, message: undefined as string | undefined }
    } catch (err) {
      const data = (err as FetchError)?.data as { message?: string } | undefined
      return { success: false, message: data?.message }
    } finally {
      store.setLoading(false)
    }
  }

  return {
    consentRequired,
    policyVersion,
    needsAcceptance,
    dataProcessingVersion,
    adultAndTermsVersion,
    legalInfo,
    missingLegalInfo,
    legalUsingDefaults,
    signupConsentsReady,
    buildSignupConsents,
    loadVersions,
    loadConsentStatus,
    acceptPolicy
  }
}
