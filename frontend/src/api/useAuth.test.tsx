import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, renderHook, waitFor } from '@testing-library/react'
import type { ReactNode } from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const { post, get, suspender, retomar } = vi.hoisted(() => ({ post: vi.fn(), get: vi.fn(), suspender: vi.fn(), retomar: vi.fn() }))
vi.mock('./client', () => ({ api: { post, get, interceptors: { response: { use: vi.fn() } } } }))
vi.mock('../lib/armazenamentoUsuario', () => ({ suspenderEnvios: suspender, retomarEnvios: retomar }))

import { useEntrar, useSair } from './useAuth'

const envolver = ({ children }: { children: ReactNode }) => (
  <QueryClientProvider client={new QueryClient({ defaultOptions: { mutations: { retry: false } } })}>{children}</QueryClientProvider>
)

beforeEach(() => {
  post.mockReset()
  get.mockReset().mockResolvedValue({ data: {} })
  suspender.mockReset()
  retomar.mockReset()
  document.cookie = 'XSRF-TOKEN=abc'
})

describe('sessão e envio dos dados', () => {
  it('entrar suspende os envios antes da requisição', async () => {
    post.mockImplementation(async () => {
      expect(suspender).toHaveBeenCalledTimes(1)
      return { data: { id: 1, email: 'a@b.c', nome: 'A' } }
    })
    const { result } = renderHook(() => useEntrar(), { wrapper: envolver })
    await act(() => result.current.mutateAsync({ email: 'a@b.c', senha: 'x' }))
    expect(post).toHaveBeenCalledWith('/api/auth/entrar', { email: 'a@b.c', senha: 'x' })
    expect(retomar).not.toHaveBeenCalled()
  })

  it('entrar com erro retoma os envios', async () => {
    post.mockRejectedValue(new Error('401'))
    const { result } = renderHook(() => useEntrar(), { wrapper: envolver })
    await act(() => result.current.mutateAsync({ email: 'a@b.c', senha: 'x' }).catch(() => undefined))
    await waitFor(() => expect(retomar).toHaveBeenCalledTimes(1))
  })

  it('sair suspende os envios antes da requisição', async () => {
    post.mockImplementation(async () => {
      expect(suspender).toHaveBeenCalledTimes(1)
      return { data: undefined }
    })
    const { result } = renderHook(() => useSair(), { wrapper: envolver })
    await act(() => result.current.mutateAsync())
    expect(post).toHaveBeenCalledWith('/api/auth/sair')
  })
})
