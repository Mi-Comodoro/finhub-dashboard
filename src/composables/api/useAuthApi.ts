import type { AuthResponseResult, RefreshResponse } from '@/types/auth'
import type { SignupConsentsPayload } from '@/types/legal.types'

export const useAuthApi = () => {
  const loginWithCredentials = async (email: string, password: string) => {
    return await $fetch<AuthResponseResult>('/api/auth/login', {
      method: 'POST',
      body: { email, password }
    })
  }

  const loginWithGoogleToken = async (
    idToken: string,
    name: string,
    rejectPhoto?: boolean,
    consents?: SignupConsentsPayload,
    inviteToken?: string
  ) => {
    return await $fetch<AuthResponseResult>('/api/auth/google', {
      method: 'POST',
      body: {
        data: {
          idToken,
          name,
          ...(rejectPhoto ? { rejectPhoto: true } : {}),
          ...(consents ?? {}),
          ...(inviteToken ? { inviteToken } : {})
        }
      }
    })
  }

  const logout = async () => {
    return await $fetch('/api/auth/logout', { method: 'POST' })
  }

  const refreshToken = async () => {
    return await $fetch<{
      success: boolean
      result: RefreshResponse
    }>('/api/auth/refresh', { method: 'POST' })
  }

  const signup = async (
    data: {
      email: string
      password: string
      name: string
      displayName?: string
      phone?: string
      gender?: string
      country?: string
      handle?: string
      inviteToken?: string
    } & Partial<SignupConsentsPayload>
  ) => {
    return await $fetch<AuthResponseResult>('/api/auth/signup', {
      method: 'POST',
      body: data
    })
  }

  /** Token de 60 s para conectar el WebSocket de notificaciones */
  const getWsToken = async () => {
    return await $fetch<{ token: string }>('/api/auth/ws-token')
  }

  return {
    loginWithCredentials,
    loginWithGoogleToken,
    logout,
    refreshToken,
    signup,
    getWsToken
  }
}
