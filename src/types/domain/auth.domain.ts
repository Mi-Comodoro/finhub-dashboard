/**
 * Domain Types - Auth Module
 * Pure business logic representations for authentication
 * These types represent what the business cares about, not API responses
 */

export type UserRole = 'admin' | 'super_admin' | 'user'

export interface User {
  readonly id: string
  readonly email: string
  readonly displayName: string
  readonly avatar: string | null
  readonly role?: UserRole
  readonly timezone?: string
  /*   readonly emailVerified: boolean
  readonly createdAt: Date
  readonly lastLoginAt: Date */
}

export interface AuthSession {
  readonly user: User
  isAuthenticated: boolean
  readonly sessionExpiresAt: Date
}

export interface OnboardingStatus {
  isCompleted: boolean
}

export type OnboardingStep = 'personal-info' | 'finances-config' | 'budget-strategy' | 'completed'

export type AccountType = 'TRIAL' | 'FREE' | 'PLUS' | 'PRO' | 'PARTNER'

/** Aviso de sesión: por expirar (no se pudo renovar), ya expirada o sin conexión para renovarla */
export interface SessionAlert {
  kind: 'expiring' | 'expired' | 'offline'
  /** Instante (ms) en que caduca el token de acceso actual */
  expiresAtMs: number
}

export interface AuthState {
  session: AuthSession | null
  sessionAlert: SessionAlert | null
  onboarding: OnboardingStatus | null
  accountType: AccountType | null
  isInitialized: boolean
  isVerified: boolean
  isLoading: boolean
  error: string | null
}

// Auth actions/events
export interface LoginRequest {
  provider: 'google'
}

export interface OnboardingUpdateRequest {
  step: OnboardingStep
  data: Record<string, unknown>
}
