import { useMutation } from '@tanstack/react-query'
import { api } from './client'
import type { AuthResposta } from '../types'

export const useLogin = () =>
  useMutation({
    mutationFn: async (dados: { email: string; senha: string }) =>
      (await api.post<AuthResposta>('/api/auth/login', dados)).data,
  })

export const useRegistro = () =>
  useMutation({
    mutationFn: async (dados: { nome: string; email: string; senha: string }) =>
      (await api.post<AuthResposta>('/api/auth/registro', dados)).data,
  })
