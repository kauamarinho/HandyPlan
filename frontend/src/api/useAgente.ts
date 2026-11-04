import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from './client'
import type { MensagemAgente, RespostaAgente } from '../types'

const CHAVE = ['agente', 'mensagens']

export const useMensagensAgente = () =>
  useQuery({
    queryKey: CHAVE,
    queryFn: async () => (await api.get<MensagemAgente[]>('/api/agente/mensagens')).data,
  })

export function useEnviarAoAgente() {
  const qc = useQueryClient()
  return useMutation({
    // O agente pode consultar e alterar a agenda antes de responder: bem mais lento que o resto da API.
    mutationFn: async (conteudo: string) =>
      (await api.post<RespostaAgente>('/api/agente/mensagem', { conteudo }, { timeout: 180000 })).data,
    onSettled: () => {
      qc.invalidateQueries({ queryKey: CHAVE })
      qc.invalidateQueries({ queryKey: ['tarefas'] })
    },
  })
}

export function useLimparAgente() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async () => api.delete('/api/agente/mensagens'),
    onSuccess: () => qc.invalidateQueries({ queryKey: CHAVE }),
  })
}
