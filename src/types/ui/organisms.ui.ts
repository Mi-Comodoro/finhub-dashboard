/**
 * UI Types - Organisms
 * Complex components combining molecules and atoms
 */

import type { CustomBucket } from '~/types/domain'
import type { Currency } from '~/utils/currency'

export interface WizardProps {
  readonly currentStep: number
  readonly totalSteps: number
  readonly canGoNext?: boolean
  readonly canGoPrevious?: boolean
  readonly isLoading?: boolean
}

export interface WizardEmits {
  'step:next': []
  'step:previous': []
  'step:goto': [step: number]
  'wizard:complete': []
}

export type OnBoardingFinances = {
  currency: Currency
  profile: 'employee' | 'freelancer' | 'business_owner'
  accountName?: string
  interestRate?: number
}
export type OnboardingFormData = {
  personalInfo: {
    displayName: string
    handle: string
    phone: string
    email: string
    gender: 'male' | 'female' | 'prefer_not_to_say'
    timezone?: string
  }
  finances: OnBoardingFinances
  budget: {
    strategy: 'BALANCED' | 'CUSTOM'
    usage: 'personal' | 'shared' | null
    customAllocations: {
      needs: number
      wants: number
      savings: number
    }
    customBuckets?: CustomBucket[]
  }
  incomes: {
    incomes: {
      source: string
      amount: number
      isAdditional: boolean
      frequency: 'monthly' | 'biweekly'
      paymentsDates: Date | [Date | null, Date | null] | null
    }[]
    isAnotherIncomesSource: boolean
  }
}

export interface LoginFormProps {
  isLoading?: boolean
  error?: string
}

export interface LoginFormEmits {
  'auth:google': []
}

export interface BudgetSummaryCardProps {
  totalIncome: number
  totalPlanned: number
  totalActual: number
  period: {
    year: number
    month: number
  }
  isEditable?: boolean
  isLoading?: boolean
}

export interface BudgetSummaryCardEmits {
  'budget:edit': []
  'budget:view-details': []
}

export interface CategoryCardProps {
  categoryId: string
  categoryName: string
  plannedAmount: number
  actualAmount: number
  remainingAmount: number
  isOverBudget: boolean
  iconName: string
  color: string
  isEditable?: boolean
}

export interface CategoryCardEmits {
  'category:update': [categoryId: string, amount: number]
  'category:view-details': [categoryId: string]
}

export interface DashboardHeaderProps {
  readonly userName: string
  readonly currentPeriod: {
    readonly year: number
    readonly month: number
  }
  readonly nextPeriod: {
    readonly year: number
    readonly month: number
  }
}

export interface DashboardHeaderEmits {
  'period:change': [year: number, month: number]
  'user:logout': []
}
