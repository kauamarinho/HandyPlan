import { useMutation, useQuery, useQueryClient, type QueryClient } from '@tanstack/react-query'
import { isAxiosError } from 'axios'
import { retomarEnvios, suspenderEnvios } from '../lib/armazenamentoUsuario'
import { api } from './client'
import type { Usuario } from '../types'

export const CHAVE_SESSAO = ['sessao']

/**
 * Garante o cookie XSRF-TOKEN antes de um POST de login. Depois de "Sair" o Spring apaga o token,
 * e ele só volta na próxima resposta do servidor: sem isso, o POST seguinte levaria 403.
 */
async function garantirCsrf() {
  if (/(?:^|;\s*)XSRF-TOKEN=/.test(document.cookie)) return
  await api.get('/api/me').catch(() => undefined)
}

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
    mutationFn: async (dados: { email: string; senha: string }) => {
      suspenderEnvios()
      await garantirCsrf()
      return (await api.post<Usuario>('/api/auth/entrar', dados)).data
    },
    onError: retomarEnvios,
    onSuccess: (u) => definirSessao(qc, u),
  })
}

export function useCadastrar() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (dados: { nome: string; email: string; senha: string }) => {
      suspenderEnvios()
      await garantirCsrf()
      return (await api.post<Usuario>('/api/auth/cadastro', dados)).data
    },
    onError: retomarEnvios,
    onSuccess: (u) => {
      // O visitante deste navegador virou a conta: a chave antiga não vale mais
      try {
        localStorage.removeItem(CHAVE_VISITANTE)
      } catch {
        // idem
      }
      definirSessao(qc, u)
    },
  })
}

/** Credenciais do visitante deste navegador: assim quem volta continua com os mesmos dados, sem login. */
const CHAVE_VISITANTE = 'handyplan-visitante'

function visitanteSalvo(): { email: string; chave: string } | null {
  try {
    const v = JSON.parse(localStorage.getItem(CHAVE_VISITANTE) ?? 'null')
    return v && typeof v.email === 'string' && typeof v.chave === 'string' ? v : null
  } catch {
    return null
  }
}

/** Entra como o visitante deste navegador (ou cria um, na primeira visita). */
export function useEntrarComoVisitante() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async () => {
      await garantirCsrf()
      return (await api.post<{ usuario: Usuario; chave: string | null }>('/api/auth/visitante', visitanteSalvo() ?? {})).data
    },
    onSuccess: ({ usuario, chave }) => {
      if (chave) {
        try {
          localStorage.setItem(CHAVE_VISITANTE, JSON.stringify({ email: usuario.email, chave }))
        } catch {
          // sem localStorage, o visitante vale só enquanto durar a sessão
        }
      }
      definirSessao(qc, usuario)
    },
  })
}

export function useSair() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async () => {
      suspenderEnvios()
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
