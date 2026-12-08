import { defineStore } from 'pinia'

interface LegalState {
  policyVersion: string
  consentRequired: boolean
  dataProcessingVersion: string
  adultAndTermsVersion: string
  needsAcceptance: boolean
  isLoading: boolean
}

export const useLegalStore = defineStore('legal', {
  state: (): LegalState => ({
    policyVersion: '',
    consentRequired: false,
    dataProcessingVersion: '',
    adultAndTermsVersion: '',
    needsAcceptance: false,
    isLoading: false
  }),

  actions: {
    setLoading(loading: boolean) {
      this.isLoading = loading
    },

    setVersions(versions: {
      policyVersion: string
      consentRequired: boolean
      dataProcessingVersion?: string
      adultAndTermsVersion?: string
    }) {
      this.policyVersion = versions.policyVersion
      this.consentRequired = versions.consentRequired
      this.dataProcessingVersion = versions.dataProcessingVersion ?? this.dataProcessingVersion
      this.adultAndTermsVersion = versions.adultAndTermsVersion ?? this.adultAndTermsVersion
    },

    setNeedsAcceptance(needsAcceptance: boolean) {
      this.needsAcceptance = needsAcceptance
    }
  }
})
