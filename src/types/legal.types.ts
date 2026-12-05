/** Fields the server requires when an account is created (email or Google). Never includes acceptedAt. */
export interface SignupConsentsPayload {
  acceptedPolicyVersion?: string
  acceptedDataProcessing: true
  dataProcessingVersion: string
  acceptedAdultAndTerms: true
  adultAndTermsVersion: string
}
