import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useMemo } from 'react'
import { api } from './client'
import { paraISODia, somarDias } from '../lib/datas'
import type { StatusTarefa, Tarefa, TarefaInput } from '../types'

const RAIZ = ['tarefas']

export const useTarefasHoje = () =>
  useQuery({
    queryKey: [...RAIZ, 'hoje'],
    queryFn: async () => (await api.get<Tarefa[]>('/api/tarefas/hoje')).data,
  })

export const useTarefasPeriodo = (de: string, ate: string) =>
  useQuery({
    queryKey: [...RAIZ, 'periodo', de, ate],
    queryFn: async () => (await api.get<Tarefa[]>('/api/tarefas', { params: { de, ate } })).data,
    // Ao trocar de semana/mês o período anterior fica na tela até o novo chegar (sem piscar "carregando")
    placeholderData: keepPreviousData,
  })

// A API exige um período (máx. 366 dias): últimos 30 dias até os próximos 180.
export function useJanelaTarefas() {
  const [de, ate] = useMemo(() => {
    const hoje = new Date()
    return [paraISODia(somarDias(hoje, -30)), paraISODia(somarDias(hoje, 180))]
  }, [])
  return useTarefasPeriodo(de, ate)
}

function useInvalidar() {
  const qc = useQueryClient()
  return () => qc.invalidateQueries({ queryKey: RAIZ })
}

export function useSalvarTarefa() {
  const invalidar = useInvalidar()
  return useMutation({
    mutationFn: async ({ id, ...dados }: TarefaInput & { id?: number }) =>
      id
        ? (await api.put<Tarefa>(`/api/tarefas/${id}`, dados)).data
        : (await api.post<Tarefa>('/api/tarefas', dados)).data,
    onSuccess: invalidar,
  })
}

export function useExcluirTarefa() {
  const invalidar = useInvalidar()
  return useMutation({
    mutationFn: async (id: number) => api.delete(`/api/tarefas/${id}`),
    onSuccess: invalidar,
  })
}

export function useAlterarStatus() {
  const invalidar = useInvalidar()
  return useMutation({
    mutationFn: async ({ id, status }: { id: number; status: StatusTarefa }) =>
      (await api.patch<Tarefa>(`/api/tarefas/${id}/status`, { status })).data,
    onSuccess: invalidar,
  })
}
