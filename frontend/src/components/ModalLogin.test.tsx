import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { AxiosError, type AxiosResponse } from 'axios'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { useUiStore } from '../stores/uiStore'
import { ModalLogin } from './ModalLogin'

const { post, get, toastErro } = vi.hoisted(() => ({ post: vi.fn(), get: vi.fn(), toastErro: vi.fn() }))
vi.mock('../api/client', () => ({ api: { post, get } }))
vi.mock('sonner', () => ({ toast: { error: toastErro, success: vi.fn() } }))

function erro401(campos: Record<string, string>) {
  const resposta = { status: 401, data: { status: 401, mensagem: 'Credenciais inválidas', campos } } as AxiosResponse
  return new AxiosError('401', 'ERR_BAD_REQUEST', undefined, undefined, resposta)
}

function abrir(modo: 'entrar' | 'cadastro') {
  useUiStore.setState({ login: modo })
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(
    <QueryClientProvider client={qc}>
      <ModalLogin />
    </QueryClientProvider>,
  )
}

describe('modal de login', () => {
  beforeEach(() => {
    post.mockReset()
    toastErro.mockReset()
    get.mockResolvedValue({ data: null })
    document.cookie = 'XSRF-TOKEN=x'
  })

  it.each(['entrar', 'cadastro'] as const)('o botão alterna a visibilidade da senha na aba %s', async (modo) => {
    const user = userEvent.setup()
    abrir(modo)
    const senha = screen.getByLabelText('Senha')
    expect(senha).toHaveAttribute('type', 'password')

    const botao = screen.getByRole('button', { name: 'Mostrar senha' })
    expect(botao).toHaveAttribute('type', 'button')
    expect(botao).toHaveAttribute('aria-pressed', 'false')

    await user.click(botao)
    expect(senha).toHaveAttribute('type', 'text')
    expect(screen.getByRole('button', { name: 'Ocultar senha' })).toHaveAttribute('aria-pressed', 'true')

    await user.click(screen.getByRole('button', { name: 'Ocultar senha' }))
    expect(senha).toHaveAttribute('type', 'password')
    expect(post).not.toHaveBeenCalled()
  })

  it('o botão é alcançável e acionável pelo teclado', async () => {
    const user = userEvent.setup()
    abrir('entrar')
    screen.getByLabelText('Senha').focus()
    await user.tab()
    expect(screen.getByRole('button', { name: 'Mostrar senha' })).toHaveFocus()
    await user.keyboard('{Enter}')
    expect(screen.getByLabelText('Senha')).toHaveAttribute('type', 'text')
  })

  it.each([
    ['email', 'E-mail não cadastrado'],
    ['senha', 'Senha incorreta'],
  ])('401 com erro em %s aparece no campo e não vira toast', async (campo, mensagem) => {
    const user = userEvent.setup()
    post.mockRejectedValue(erro401({ [campo]: mensagem }))
    abrir('entrar')
    await user.type(screen.getByLabelText('E-mail'), 'a@b.com')
    await user.type(screen.getByLabelText('Senha'), 'segredo{Enter}')

    const alerta = await screen.findByRole('alert')
    expect(alerta).toHaveTextContent(mensagem)
    await waitFor(() => expect(post).toHaveBeenCalled())
    expect(toastErro).not.toHaveBeenCalled()
  })
})
