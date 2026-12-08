import type {
  AccountReceivable,
  AccountReceivableSummary,
  CreateAccountReceivableDto,
  RegisterCollectionDto
} from '~/types/accounts-receivable.types'

// The API calls the free text `description`; the screens call it `notes`
const toBody = <T extends { notes?: string }>({ notes, ...rest }: T) => ({
  ...rest,
  ...(notes !== undefined ? { description: notes } : {})
})

const fromApi = (account: AccountReceivable & { description?: string }): AccountReceivable => ({
  ...account,
  notes: account.notes ?? account.description
})

export function useAccountsReceivableApi() {
  const getAll = async () => {
    const { success, result } = await $fetch<{ success: boolean; result: AccountReceivable[] }>(
      '/api/receivables'
    )
    return { success, result: result?.map(fromApi) ?? [] }
  }

  const getSummary = () =>
    $fetch<{ success: boolean; result: AccountReceivableSummary }>('/api/receivables/summary')

  const getById = async (id: string) => {
    const { success, result } = await $fetch<{ success: boolean; result: AccountReceivable }>(
      `/api/receivables/${id}`
    )
    return { success, result: result && fromApi(result) }
  }

  const create = (dto: CreateAccountReceivableDto) =>
    $fetch<{ success: boolean; result: AccountReceivable }>('/api/receivables', {
      method: 'POST',
      body: toBody(dto)
    })

  const update = (id: string, dto: Partial<CreateAccountReceivableDto>) =>
    $fetch<{ success: boolean; result: AccountReceivable }>(`/api/receivables/${id}`, {
      method: 'PATCH',
      body: toBody(dto)
    })

  const remove = (id: string) =>
    $fetch<{ success: boolean }>(`/api/receivables/${id}`, { method: 'DELETE' })

  const registerCollection = (id: string, dto: RegisterCollectionDto) =>
    $fetch<{ success: boolean; result: unknown }>(`/api/receivables/${id}/collections`, {
      method: 'POST',
      body: dto
    })

  return { getAll, getById, getSummary, create, update, remove, registerCollection }
}
