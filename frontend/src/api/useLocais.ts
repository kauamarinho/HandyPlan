import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from './client'
import type { Local, LocalInput } from '../types'

const CHAVE = ['locais']

export const useLocais = () =>
  useQuery({ queryKey: CHAVE, queryFn: async () => (await api.get<Local[]>('/api/locais')).data })

export function useSalvarLocal() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({ id, ...dados }: LocalInput & { id?: number }) =>
      id
        ? (await api.put<Local>(`/api/locais/${id}`, dados)).data
        : (await api.post<Local>('/api/locais', dados)).data,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: CHAVE })
      // tarefas embutem o local (ele some delas ao ser excluído)
      qc.invalidateQueries({ queryKey: ['tarefas'] })
    },
  })
}

export function useExcluirLocal() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (id: number) => api.delete(`/api/locais/${id}`),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: CHAVE })
      // tarefas embutem o local (ele some delas ao ser excluído)
      qc.invalidateQueries({ queryKey: ['tarefas'] })
    },
  })
}
