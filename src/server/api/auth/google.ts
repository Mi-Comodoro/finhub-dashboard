import { ACCESS_TOKEN, ACCOUNT_TYPE, REFRESH_TOKEN, TOKEN_EXPIRES_AT } from '~/common/constants'
import type { AuthResponse } from '~/types/auth'

import { loginError } from '../utils/auth.error'
import {
  getCookieOptions,
  getRefreshCookieOptions,
  REFRESH_COOKIE_PATH
} from '../utils/cookie-options'

export default defineEventHandler(async event => {
  const config = useRuntimeConfig()
  const body = await readBody(event)
  const payload = body?.data

  if (!payload?.idToken || !payload?.name) {
    throw createError({ statusCode: 400, message: 'data.idToken y data.name son requeridos' })
  }

  deleteCookie(event, ACCESS_TOKEN)
  deleteCookie(event, REFRESH_TOKEN, { path: REFRESH_COOKIE_PATH })
  deleteCookie(event, ACCOUNT_TYPE)
  deleteCookie(event, TOKEN_EXPIRES_AT)

  const backendBody = {
    data: {
      idToken: payload.idToken,
      name: payload.name,
      ...(payload.rejectPhoto ? { rejectPhoto: true } : {}),
      ...(payload.acceptedPolicyVersion
        ? { acceptedPolicyVersion: String(payload.acceptedPolicyVersion) }
        : {}),
      // New account only: the two sign-up acceptances and the versions the person saw (no acceptedAt)
      ...(payload.acceptedDataProcessing === true
        ? {
            acceptedDataProcessing: true,
            dataProcessingVersion: String(payload.dataProcessingVersion ?? '')
          }
        : {}),
      ...(payload.acceptedAdultAndTerms === true
        ? {
            acceptedAdultAndTerms: true,
            adultAndTermsVersion: String(payload.adultAndTermsVersion ?? '')
          }
        : {}),
      ...(payload.inviteToken ? { inviteToken: String(payload.inviteToken) } : {})
    }
  }

  const response = await $fetch<AuthResponse>(`${config.public.apiBase}/auth/google`, {
    method: 'POST',
    body: backendBody,
    // The server stores the real browser as evidence of the acceptance
    headers: { 'user-agent': getRequestHeader(event, 'user-agent') ?? '' },
    onResponseError: ({ response }) => {
      console.error('❌ Error del backend en /auth/google:', response.status, response.statusText)
      // New account without the data-policy authorization: the screen shows the checkbox
      if (
        response.status === 400 &&
        (response._data?.error === 'ConsentRequired' ||
          response._data?.error === 'ConsentsRequired')
      ) {
        throw createError({
          statusCode: 400,
          message: response._data.message,
          data: { code: 'CONSENT_REQUIRED' }
        })
      }
      // The version shown is no longer the current one: the screen reloads the texts
      if (response.status === 400 && response._data?.error === 'ConsentVersionOutdated') {
        throw createError({
          statusCode: 400,
          message: response._data.message,
          data: { code: 'CONSENT_VERSION_OUTDATED' }
        })
      }
      // Closed beta: a new Google account needs an invitation issued for that email
      if (response.status === 403 && response._data?.error === 'BetaInviteRequired') {
        throw createError({
          statusCode: 403,
          message: response._data.message,
          data: { code: 'BETA_INVITE_REQUIRED' }
        })
      }
      loginError(response.status)
    }
  })

  const { token, refreshToken, accountType, expiresAt } = response.data

  setCookie(event, ACCESS_TOKEN, token, getCookieOptions(event))
  setCookie(event, REFRESH_TOKEN, refreshToken, getRefreshCookieOptions(event))
  setCookie(event, ACCOUNT_TYPE, accountType, getCookieOptions(event))
  setCookie(event, TOKEN_EXPIRES_AT, String(expiresAt), getCookieOptions(event))

  return { success: response.success, result: response.data }
})
