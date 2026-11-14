import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from './client'

export interface TokenAcesso {
  id: number
  nome: string
  /** Começo do token, só para reconhecê-lo na lista */
  prefixo: string
  criadoEm: string
  ultimoUso: string | null
  /** O token inteiro: vem só na criação e nunca mais */
  token: string | null
}

const CHAVE = ['tokens']

export const useTokens = () => useQuery({ queryKey: CHAVE, queryFn: async () => (await api.get<TokenAcesso[]>('/api/tokens')).data })

export function useCriarToken() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (nome: string) => (await api.post<TokenAcesso>('/api/tokens', { nome })).data,
    onSuccess: () => qc.invalidateQueries({ queryKey: CHAVE }),
  })
}

export function useRevogarToken() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (id: number) => api.delete(`/api/tokens/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: CHAVE }),
  })
}
