import type {
  AccountPayable,
  AccountPayableSummary,
  CreateAccountPayableDto,
  RegisterPaymentDto
} from '~/types/accounts-payable.types'

// The API calls the free text `description`; the screens call it `notes`
const toBody = <T extends { notes?: string }>({ notes, ...rest }: T) => ({
  ...rest,
  ...(notes !== undefined ? { description: notes } : {})
})

const fromApi = (account: AccountPayable & { description?: string }): AccountPayable => ({
  ...account,
  notes: account.notes ?? account.description
})

export function useAccountsPayableApi() {
  // En SSR reenvia la cookie de sesion del request entrante
  const requestFetch = import.meta.server ? useRequestFetch() : $fetch

  const getAll = async () => {
    const { success, result } = await requestFetch<{ success: boolean; result: AccountPayable[] }>(
      '/api/accounts-payable'
    )
    return { success, result: result?.map(fromApi) ?? [] }
  }

  const getSummary = () =>
    requestFetch<{ success: boolean; result: AccountPayableSummary }>(
      '/api/accounts-payable/summary'
    )

  const create = (dto: CreateAccountPayableDto) =>
    $fetch<{ success: boolean; result: AccountPayable }>('/api/accounts-payable', {
      method: 'POST',
      body: toBody(dto)
    })

  const update = (id: string, dto: Partial<CreateAccountPayableDto>) =>
    $fetch<{ success: boolean; result: AccountPayable }>(`/api/accounts-payable/${id}`, {
      method: 'PATCH',
      body: toBody(dto)
    })

  const remove = (id: string) =>
    $fetch<{ success: boolean; result: { id: string } }>(`/api/accounts-payable/${id}`, {
      method: 'DELETE'
    })

  const registerPayment = (id: string, dto: RegisterPaymentDto) =>
    $fetch<{ success: boolean; result: AccountPayable }>(`/api/accounts-payable/${id}/payments`, {
      method: 'POST',
      body: dto
    })

  return { getAll, getSummary, create, update, remove, registerPayment }
}
