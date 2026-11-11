import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from './client'
import type { MensagemAgente, RespostaAgente } from '../types'

const CHAVE = ['agente', 'mensagens']
/** Tempo mínimo, em ms, entre mandar a mensagem e a resposta do Handy aparecer */
const TEMPO_DIGITANDO = 1800

export const useMensagensAgente = () =>
  useQuery({
    queryKey: CHAVE,
    queryFn: async () => (await api.get<MensagemAgente[]>('/api/agente/mensagens')).data,
  })

export function useEnviarAoAgente() {
  const qc = useQueryClient()
  return useMutation({
    // O agente pode consultar e alterar a agenda antes de responder: bem mais lento que o resto da API.
    // A resposta espera pelo menos TEMPO_DIGITANDO: o "digitando…" aparece como numa conversa de verdade,
    // em vez de a resposta pular na tela no mesmo instante em que a mensagem sai.
    mutationFn: async (conteudo: string) => {
      const [resposta] = await Promise.all([
        api.post<RespostaAgente>('/api/agente/mensagem', { conteudo }, { timeout: 180000 }),
        new Promise((pronto) => setTimeout(pronto, TEMPO_DIGITANDO)),
      ])
      return resposta.data
    },
    // Devolver a promessa faz a mutação esperar a conversa recarregar: o "digitando…" só sai
    // quando a resposta já está na tela, sem a mensagem enviada piscar no meio do caminho.
    // As tarefas também recarregam: calendário, programação semanal e tarefas do dia mostram o que o Handy marcou.
    onSettled: () => Promise.all([qc.invalidateQueries({ queryKey: CHAVE }), qc.invalidateQueries({ queryKey: ['tarefas'] })]),
  })
}

export function useLimparAgente() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async () => api.delete('/api/agente/mensagens'),
    onSuccess: () => qc.invalidateQueries({ queryKey: CHAVE }),
  })
}
