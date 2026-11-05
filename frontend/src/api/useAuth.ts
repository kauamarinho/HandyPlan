import { useMutation, useQuery, useQueryClient, type QueryClient } from '@tanstack/react-query'
import { isAxiosError } from 'axios'
import { api } from './client'
import type { Usuario } from '../types'

export const CHAVE_SESSAO = ['sessao']

/** Usuário logado, ou null se não houver sessão (401). */
export const useSessao = () =>
  useQuery({
    queryKey: CHAVE_SESSAO,
    queryFn: async (): Promise<Usuario | null> => {
      try {
        return (await api.get<Usuario>('/api/me')).data
      } catch (e) {
        if (isAxiosError(e) && e.response?.status === 401) return null
        throw e
      }
    },
    retry: false,
    staleTime: Infinity,
  })

/** Ao trocar de usuário, nada do anterior pode ficar no cache. */
function definirSessao(qc: QueryClient, usuario: Usuario | null) {
  qc.removeQueries({ predicate: (q) => q.queryKey[0] !== CHAVE_SESSAO[0] })
  qc.setQueryData(CHAVE_SESSAO, usuario)
}

export function useEntrar() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (dados: { email: string; senha: string }) => (await api.post<Usuario>('/api/auth/entrar', dados)).data,
    onSuccess: (u) => definirSessao(qc, u),
  })
}

export function useCadastrar() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (dados: { nome: string; email: string; senha: string }) =>
      (await api.post<Usuario>('/api/auth/cadastro', dados)).data,
    onSuccess: (u) => definirSessao(qc, u),
  })
}

export function useEntrarComoVisitante() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async () => (await api.post<Usuario>('/api/auth/visitante')).data,
    onSuccess: (u) => definirSessao(qc, u),
  })
}

export function useSair() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async () => {
      await api.post('/api/auth/sair')
    },
    // Mesmo se a sessão já tiver expirado no servidor, sai da tela.
    onSettled: () => definirSessao(qc, null),
  })
}

/** Qualquer 401 fora do login (sessão expirou) volta para a tela de entrada. */
export function vigiarSessao(qc: QueryClient) {
  return api.interceptors.response.use(undefined, (erro) => {
    const url: string = erro?.config?.url ?? ''
    if (isAxiosError(erro) && erro.response?.status === 401 && !url.includes('/api/auth/') && !url.endsWith('/api/me')) {
      definirSessao(qc, null)
    }
    return Promise.reject(erro)
  })
}
