import { useQuery } from '@tanstack/react-query'
import { api } from './client'
import type { Usuario } from '../types'

/** Usuário padrão único da API. */
export const useMe = () =>
  useQuery({ queryKey: ['me'], queryFn: async () => (await api.get<Usuario>('/api/me')).data })
