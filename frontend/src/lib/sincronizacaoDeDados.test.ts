import { AxiosError, type AxiosResponse } from 'axios'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { create } from 'zustand'
import { persist } from 'zustand/middleware'

const api = vi.hoisted(() => ({ buscarDados: vi.fn(), enviarDado: vi.fn(), apagarDado: vi.fn() }))

vi.mock('../api/dados', async (importarOriginal) => ({ ...(await importarOriginal<typeof import('../api/dados')>()), ...api }))

import { armazenamentoDoUsuario, registrarStoreDoUsuario, retomarEnvios, suspenderEnvios, usarDadosDoUsuario } from './armazenamentoUsuario'
import { restaurarCopia } from './backup'
import { classificarFalha } from '../api/dados'

const NOME = 'handyplan-teste-sync'

const useTeste = create<{ itens: string[] }>()(
  persist(() => ({ itens: [] as string[] }), { name: NOME, version: 1, storage: armazenamentoDoUsuario, skipHydration: true }),
)
registrarStoreDoUsuario(useTeste)

const guardado = (itens: string[]) => JSON.stringify({ state: { itens }, version: 1 })

function erroHttp(status: number) {
  return new AxiosError('falhou', 'ERR_BAD_REQUEST', undefined, undefined, { status } as AxiosResponse)
}

const erroDeRede = () => new AxiosError('rede', 'ERR_NETWORK')

beforeEach(() => {
  vi.useFakeTimers()
  api.buscarDados.mockReset().mockResolvedValue({})
  api.enviarDado.mockReset().mockResolvedValue(undefined)
  api.apagarDado.mockReset().mockResolvedValue(undefined)
})

afterEach(async () => {
  await usarDadosDoUsuario(null)
  vi.useRealTimers()
})

describe('sincronização dos dados com o servidor', () => {
  it('o valor do servidor vence o local e atualiza o cache', async () => {
    localStorage.setItem(`${NOME}:u1`, guardado(['velho']))
    api.buscarDados.mockResolvedValue({ [NOME]: guardado(['do servidor']) })
    await usarDadosDoUsuario(1)
    expect(useTeste.getState().itens).toEqual(['do servidor'])
    expect(localStorage.getItem(`${NOME}:u1`)).toBe(guardado(['do servidor']))
    await vi.advanceTimersByTimeAsync(2000)
    expect(api.enviarDado).not.toHaveBeenCalled()
  })

  it('o servidor passa pelo migrate do persist', async () => {
    api.buscarDados.mockResolvedValue({ [NOME]: JSON.stringify({ state: { itens: ['v0'] }, version: 0 }) })
    const useMigrado = create<{ itens: string[] }>()(
      persist(() => ({ itens: [] as string[] }), {
        name: NOME,
        version: 1,
        storage: armazenamentoDoUsuario,
        skipHydration: true,
        migrate: (estado) => ({ itens: [...(estado as { itens: string[] }).itens, 'migrado'] }),
      }),
    )
    registrarStoreDoUsuario(useMigrado)
    await usarDadosDoUsuario(1)
    expect(useMigrado.getState().itens).toEqual(['v0', 'migrado'])
  })

  it('o local sobe quando o servidor não tem a chave', async () => {
    localStorage.setItem(`${NOME}:u1`, guardado(['local']))
    await usarDadosDoUsuario(1)
    expect(useTeste.getState().itens).toEqual(['local'])
    await vi.advanceTimersByTimeAsync(800)
    expect(api.enviarDado).toHaveBeenCalledWith(NOME, guardado(['local']))
  })

  it('o PUT espera o debounce e manda só o último valor', async () => {
    await usarDadosDoUsuario(1)
    useTeste.setState({ itens: ['a'] })
    await vi.advanceTimersByTimeAsync(500)
    useTeste.setState({ itens: ['a', 'b'] })
    await vi.advanceTimersByTimeAsync(799)
    expect(api.enviarDado).not.toHaveBeenCalled()
    await vi.advanceTimersByTimeAsync(1)
    expect(api.enviarDado).toHaveBeenCalledTimes(1)
    expect(api.enviarDado).toHaveBeenCalledWith(NOME, guardado(['a', 'b']))
  })

  it('tenta de novo depois de uma falha de rede e quando a conexão volta', async () => {
    await usarDadosDoUsuario(1)
    api.enviarDado.mockRejectedValueOnce(erroDeRede())
    useTeste.setState({ itens: ['x'] })
    await vi.advanceTimersByTimeAsync(800)
    expect(api.enviarDado).toHaveBeenCalledTimes(1)
    await vi.advanceTimersByTimeAsync(2000)
    expect(api.enviarDado).toHaveBeenCalledTimes(2)
    await vi.advanceTimersByTimeAsync(60000)
    expect(api.enviarDado).toHaveBeenCalledTimes(2)

    api.enviarDado.mockRejectedValueOnce(erroHttp(503))
    useTeste.setState({ itens: ['y'] })
    await vi.advanceTimersByTimeAsync(800)
    expect(api.enviarDado).toHaveBeenCalledTimes(3)
    window.dispatchEvent(new Event('online'))
    await vi.advanceTimersByTimeAsync(0)
    expect(api.enviarDado).toHaveBeenCalledTimes(4)
    expect(api.enviarDado).toHaveBeenLastCalledWith(NOME, guardado(['y']))
  })

  it('ao esconder a página ou fechar a aba, envia na hora o que está pendente', async () => {
    await usarDadosDoUsuario(1)
    useTeste.setState({ itens: ['a'] })
    expect(api.enviarDado).not.toHaveBeenCalled()
    window.dispatchEvent(new Event('pagehide'))
    await vi.advanceTimersByTimeAsync(0)
    expect(api.enviarDado).toHaveBeenCalledTimes(1)
    expect(api.enviarDado).toHaveBeenLastCalledWith(NOME, guardado(['a']))

    useTeste.setState({ itens: ['b'] })
    const visibilidade = vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('hidden')
    document.dispatchEvent(new Event('visibilitychange'))
    await vi.advanceTimersByTimeAsync(0)
    visibilidade.mockRestore()
    expect(api.enviarDado).toHaveBeenCalledTimes(2)
    expect(api.enviarDado).toHaveBeenLastCalledWith(NOME, guardado(['b']))
  })

  it('visibilitychange com a página visível não envia nada', async () => {
    await usarDadosDoUsuario(1)
    useTeste.setState({ itens: ['a'] })
    const visibilidade = vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('visible')
    document.dispatchEvent(new Event('visibilitychange'))
    await vi.advanceTimersByTimeAsync(0)
    visibilidade.mockRestore()
    expect(api.enviarDado).not.toHaveBeenCalled()
  })

  it('erro 4xx de validação não entra em loop', async () => {
    const erro = vi.spyOn(console, 'error').mockImplementation(() => {})
    await usarDadosDoUsuario(1)
    api.enviarDado.mockRejectedValue(erroHttp(400))
    useTeste.setState({ itens: ['x'] })
    await vi.advanceTimersByTimeAsync(120000)
    window.dispatchEvent(new Event('online'))
    await vi.advanceTimersByTimeAsync(120000)
    expect(api.enviarDado).toHaveBeenCalledTimes(1)
    expect(erro).toHaveBeenCalled()
    erro.mockRestore()
  })

  it('pendência não enviada vence o servidor na próxima abertura', async () => {
    await usarDadosDoUsuario(1)
    api.enviarDado.mockRejectedValue(erroDeRede())
    useTeste.setState({ itens: ['offline'] })
    await vi.advanceTimersByTimeAsync(800)
    await usarDadosDoUsuario(null)

    api.enviarDado.mockReset().mockResolvedValue(undefined)
    api.buscarDados.mockResolvedValue({ [NOME]: guardado(['antigo do servidor']) })
    await usarDadosDoUsuario(1)
    expect(useTeste.getState().itens).toEqual(['offline'])
    await vi.advanceTimersByTimeAsync(800)
    expect(api.enviarDado).toHaveBeenCalledWith(NOME, guardado(['offline']))
  })

  it('sem rede ao abrir, segue com o local', async () => {
    localStorage.setItem(`${NOME}:u1`, guardado(['local']))
    api.buscarDados.mockRejectedValue(erroDeRede())
    await usarDadosDoUsuario(1)
    expect(useTeste.getState().itens).toEqual(['local'])
    await vi.advanceTimersByTimeAsync(5000)
    expect(api.enviarDado).not.toHaveBeenCalled()
  })

  it('remover apaga no servidor', async () => {
    api.buscarDados.mockResolvedValue({ [NOME]: guardado(['a']) })
    await usarDadosDoUsuario(1)
    useTeste.persist.clearStorage()
    expect(localStorage.getItem(`${NOME}:u1`)).toBeNull()
    await vi.advanceTimersByTimeAsync(800)
    expect(api.apagarDado).toHaveBeenCalledWith(NOME)
  })

  it('valor acima do limite fica só local, sem tentar enviar', async () => {
    await usarDadosDoUsuario(1)
    useTeste.setState({ itens: ['x'.repeat(5_000_001)] })
    await vi.advanceTimersByTimeAsync(120000)
    expect(api.enviarDado).not.toHaveBeenCalled()
    expect(useTeste.getState().itens[0]).toHaveLength(5_000_001)
  })

  it('depois de restaurar uma cópia, o local restaurado vence o servidor e sobe', async () => {
    api.buscarDados.mockResolvedValue({ [NOME]: guardado(['antigo do servidor']), 'handyplan-textos': '{"state":{},"version":1}' })
    await usarDadosDoUsuario(1)
    await usarDadosDoUsuario(null)

    const copia = { app: 'handyplan' as const, versao: 1 as const, criadoEm: '', dados: { [NOME]: guardado(['restaurado']) } }
    restaurarCopia(1, copia)

    await usarDadosDoUsuario(1)
    expect(useTeste.getState().itens).toEqual(['restaurado'])
    await vi.advanceTimersByTimeAsync(800)
    expect(api.enviarDado).toHaveBeenCalledWith(NOME, guardado(['restaurado']))
    expect(api.apagarDado).toHaveBeenCalledWith('handyplan-textos')
  })

  it('suspender os envios cancela o que estava agendado e mantém a pendência para depois', async () => {
    await usarDadosDoUsuario(1)
    useTeste.setState({ itens: ['pendente'] })
    suspenderEnvios()
    useTeste.setState({ itens: ['pendente', 'mais'] })
    await vi.advanceTimersByTimeAsync(60000)
    expect(api.enviarDado).not.toHaveBeenCalled()

    await usarDadosDoUsuario(2)
    await vi.advanceTimersByTimeAsync(5000)
    expect(api.enviarDado).not.toHaveBeenCalled()

    await usarDadosDoUsuario(1)
    expect(useTeste.getState().itens).toEqual(['pendente', 'mais'])
    await vi.advanceTimersByTimeAsync(800)
    expect(api.enviarDado).toHaveBeenCalledWith(NOME, guardado(['pendente', 'mais']))
  })

  it('retomar os envios manda as pendências quando o login falha', async () => {
    await usarDadosDoUsuario(1)
    useTeste.setState({ itens: ['a'] })
    suspenderEnvios()
    await vi.advanceTimersByTimeAsync(5000)
    expect(api.enviarDado).not.toHaveBeenCalled()
    retomarEnvios()
    await vi.advanceTimersByTimeAsync(0)
    expect(api.enviarDado).toHaveBeenCalledWith(NOME, guardado(['a']))
  })

  it('pendências do usuário anterior não vão para o próximo', async () => {
    await usarDadosDoUsuario(1)
    useTeste.setState({ itens: ['do usuario 1'] })
    await usarDadosDoUsuario(2)
    await vi.advanceTimersByTimeAsync(5000)
    expect(api.enviarDado).not.toHaveBeenCalled()
    expect(useTeste.getState().itens).toEqual([])
    expect(localStorage.getItem(`${NOME}:u2`)).toBeNull()

    await usarDadosDoUsuario(1)
    expect(useTeste.getState().itens).toEqual(['do usuario 1'])
    await vi.advanceTimersByTimeAsync(800)
    expect(api.enviarDado).toHaveBeenCalledTimes(1)
    expect(api.enviarDado).toHaveBeenCalledWith(NOME, guardado(['do usuario 1']))
  })

  it('o dado legado não é apagado quando o servidor já tem a chave', async () => {
    localStorage.setItem(NOME, guardado(['legado']))
    api.buscarDados.mockResolvedValue({ [NOME]: guardado(['do servidor']) })
    await usarDadosDoUsuario(7, { adotarAntigos: true })
    expect(useTeste.getState().itens).toEqual(['do servidor'])
    expect(localStorage.getItem(NOME)).toBe(guardado(['legado']))
  })

  it('o dado legado é adotado e enviado quando o servidor não tem a chave', async () => {
    localStorage.setItem(NOME, guardado(['legado']))
    await usarDadosDoUsuario(7, { adotarAntigos: true })
    expect(useTeste.getState().itens).toEqual(['legado'])
    expect(localStorage.getItem(NOME)).toBeNull()
    await vi.advanceTimersByTimeAsync(800)
    expect(api.enviarDado).toHaveBeenCalledWith(NOME, guardado(['legado']))
  })

  it('restaurar uma cópia logo após uma edição envia o valor restaurado', async () => {
    await usarDadosDoUsuario(7)
    useTeste.setState({ itens: ['edicao-recente'] })
    restaurarCopia(7, { app: 'handyplan', versao: 1, criadoEm: '', dados: { [NOME]: guardado(['do-backup']) } })
    await vi.advanceTimersByTimeAsync(900)
    expect(api.enviarDado).toHaveBeenLastCalledWith(NOME, guardado(['do-backup']))
  })

  it('413 é definitiva: fica local e não tenta de novo', async () => {
    api.enviarDado.mockRejectedValue(erroHttp(413))
    await usarDadosDoUsuario(7)
    useTeste.setState({ itens: ['grande'] })
    await vi.advanceTimersByTimeAsync(60000)
    expect(api.enviarDado).toHaveBeenCalledTimes(1)
    expect(localStorage.getItem('pendentes-handyplan:u7')).toContain('local')
  })

  it('429 tenta de novo respeitando o Retry-After', async () => {
    const limite = new AxiosError('limite', 'ERR_BAD_REQUEST', undefined, undefined, { status: 429, headers: { 'retry-after': '20' } } as unknown as AxiosResponse)
    api.enviarDado.mockRejectedValueOnce(limite)
    await usarDadosDoUsuario(7)
    useTeste.setState({ itens: ['a'] })
    await vi.advanceTimersByTimeAsync(800)
    expect(api.enviarDado).toHaveBeenCalledTimes(1)
    await vi.advanceTimersByTimeAsync(19000)
    expect(api.enviarDado).toHaveBeenCalledTimes(1)
    await vi.advanceTimersByTimeAsync(1500)
    expect(api.enviarDado).toHaveBeenCalledTimes(2)
  })

  it('ao voltar a conexão refaz a carga que tinha falhado sem sobrescrever pendências', async () => {
    localStorage.setItem(`${NOME}:u7`, guardado(['cache']))
    api.buscarDados.mockRejectedValueOnce(erroDeRede())
    await usarDadosDoUsuario(7)
    expect(useTeste.getState().itens).toEqual(['cache'])
    api.buscarDados.mockResolvedValue({ [NOME]: guardado(['do servidor']) })
    window.dispatchEvent(new Event('online'))
    await vi.advanceTimersByTimeAsync(0)
    expect(api.buscarDados).toHaveBeenCalledTimes(2)
    expect(useTeste.getState().itens).toEqual(['do servidor'])
  })

  it('ao voltar a conexão, uma edição pendente vence o servidor', async () => {
    api.buscarDados.mockRejectedValueOnce(erroDeRede())
    await usarDadosDoUsuario(7)
    useTeste.setState({ itens: ['pendente'] })
    api.buscarDados.mockResolvedValue({ [NOME]: guardado(['do servidor']) })
    window.dispatchEvent(new Event('online'))
    await vi.advanceTimersByTimeAsync(0)
    expect(useTeste.getState().itens).toEqual(['pendente'])
    await vi.advanceTimersByTimeAsync(800)
    expect(api.enviarDado).toHaveBeenLastCalledWith(NOME, guardado(['pendente']))
  })

  it('409 de PUTs concorrentes é temporária: tenta de novo e sobe', async () => {
    expect(classificarFalha(erroHttp(409))).toBe('temporaria')
    await usarDadosDoUsuario(7)
    api.enviarDado.mockRejectedValueOnce(erroHttp(409))
    useTeste.setState({ itens: ['a'] })
    await vi.advanceTimersByTimeAsync(800)
    expect(api.enviarDado).toHaveBeenCalledTimes(1)
    await vi.advanceTimersByTimeAsync(2000)
    expect(api.enviarDado).toHaveBeenCalledTimes(2)
    expect(localStorage.getItem('pendentes-handyplan:u7')).toBeNull()
  })

  it('com a carga inicial falha, o legado não é adotado nem sobe por cima do servidor', async () => {
    localStorage.setItem(NOME, guardado(['legado']))
    api.buscarDados.mockRejectedValue(erroDeRede())
    await usarDadosDoUsuario(7, { adotarAntigos: true })
    await vi.advanceTimersByTimeAsync(900)
    expect(api.enviarDado).not.toHaveBeenCalled()
    expect(localStorage.getItem(NOME)).toBe(guardado(['legado']))

    api.buscarDados.mockResolvedValue({ [NOME]: guardado(['do servidor']) })
    window.dispatchEvent(new Event('online'))
    await vi.advanceTimersByTimeAsync(2000)
    expect(useTeste.getState().itens).toEqual(['do servidor'])
    expect(api.enviarDado).not.toHaveBeenCalled()
    expect(localStorage.getItem(NOME)).toBe(guardado(['legado']))
  })

  it('com a carga inicial falha, o legado é adotado quando a carga volta e o servidor não tem a chave', async () => {
    localStorage.setItem(NOME, guardado(['legado']))
    api.buscarDados.mockRejectedValueOnce(erroDeRede())
    await usarDadosDoUsuario(7, { adotarAntigos: true })
    expect(api.enviarDado).not.toHaveBeenCalled()
    window.dispatchEvent(new Event('online'))
    await vi.advanceTimersByTimeAsync(900)
    expect(useTeste.getState().itens).toEqual(['legado'])
    expect(api.enviarDado).toHaveBeenCalledWith(NOME, guardado(['legado']))
  })

  it('com a carga inicial falha, a edição do usuário só sobe depois da carga e vence o servidor', async () => {
    localStorage.setItem(`${NOME}:u7`, guardado(['velho']))
    api.buscarDados.mockRejectedValue(erroDeRede())
    await usarDadosDoUsuario(7)
    useTeste.setState({ itens: ['velho', 'novo'] })
    await vi.advanceTimersByTimeAsync(1500)
    expect(api.enviarDado).not.toHaveBeenCalled()
    expect(localStorage.getItem('pendentes-handyplan:u7')).toContain('enviar')

    api.buscarDados.mockResolvedValue({ [NOME]: guardado(['servidor mais novo']) })
    window.dispatchEvent(new Event('online'))
    await vi.advanceTimersByTimeAsync(900)
    expect(api.enviarDado).toHaveBeenCalledTimes(1)
    expect(api.enviarDado).toHaveBeenCalledWith(NOME, guardado(['velho', 'novo']))
    expect(useTeste.getState().itens).toEqual(['velho', 'novo'])
  })

  it('com a carga inicial falha, o cache velho sem edição não sobe e o servidor vence', async () => {
    localStorage.setItem(`${NOME}:u7`, guardado(['velho']))
    api.buscarDados.mockRejectedValue(erroDeRede())
    await usarDadosDoUsuario(7)
    await vi.advanceTimersByTimeAsync(1500)
    api.buscarDados.mockResolvedValue({ [NOME]: guardado(['servidor']) })
    window.dispatchEvent(new Event('online'))
    await vi.advanceTimersByTimeAsync(900)
    expect(useTeste.getState().itens).toEqual(['servidor'])
    expect(api.enviarDado).not.toHaveBeenCalled()
  })

  it('a carga inicial falha tenta de novo sozinha com espera crescente', async () => {
    api.buscarDados.mockRejectedValueOnce(erroDeRede()).mockRejectedValueOnce(erroDeRede())
    await usarDadosDoUsuario(7)
    expect(api.buscarDados).toHaveBeenCalledTimes(1)
    await vi.advanceTimersByTimeAsync(2000)
    expect(api.buscarDados).toHaveBeenCalledTimes(2)
    await vi.advanceTimersByTimeAsync(3900)
    expect(api.buscarDados).toHaveBeenCalledTimes(2)
    await vi.advanceTimersByTimeAsync(200)
    expect(api.buscarDados).toHaveBeenCalledTimes(3)
    await vi.advanceTimersByTimeAsync(60000)
    expect(api.buscarDados).toHaveBeenCalledTimes(3)
  })
})
