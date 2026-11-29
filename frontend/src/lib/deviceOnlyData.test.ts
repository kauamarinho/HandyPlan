import { AxiosError } from 'axios'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const api = vi.hoisted(() => ({ buscarDados: vi.fn(), enviarDado: vi.fn(), apagarDado: vi.fn() }))

vi.mock('../api/dados', async (importarOriginal) => ({ ...(await importarOriginal<typeof import('../api/dados')>()), ...api }))

import { useFinancasStore, type Lancamento } from '../stores/financasStore'
import { useFixasStore } from '../stores/fixasStore'
import { usarDadosDoUsuario } from './armazenamentoUsuario'
import { mergeStoredValues } from './deviceOnlyData'

const KEY = 'handyplan-financas'
const FIXED_KEY = 'handyplan-fixas'
const DEVICE = `${KEY}:u1`
const MARKS = 'pendentes-handyplan:u1'

const entry = (id: string): Lancamento => ({ id, tipo: 'despesa', descricao: id, valor: 10, categoria: 'Lazer', data: '2026-11-01' })
const stored = (...ids: string[]) => JSON.stringify({ state: { lancamentos: ids.map(entry) }, version: 1 })
const idsOf = (value: string | null) => (JSON.parse(value ?? '{"state":{"lancamentos":[]}}').state.lancamentos as Lancamento[]).map((l) => l.id)
const ids = () => useFinancasStore.getState().lancamentos.map((l) => l.id)
const networkError = () => new AxiosError('rede', 'ERR_NETWORK')

beforeEach(() => {
  localStorage.clear()
  vi.useFakeTimers()
  api.buscarDados.mockReset().mockResolvedValue({})
  api.enviarDado.mockReset().mockResolvedValue(undefined)
  api.apagarDado.mockReset().mockResolvedValue(undefined)
})

afterEach(async () => {
  await usarDadosDoUsuario(null)
  vi.restoreAllMocks()
  vi.useRealTimers()
})

describe('finanças só no aparelho', () => {
  it('nunca envia lançamentos nem despesas fixas, nem ao fechar a página', async () => {
    await usarDadosDoUsuario(1)
    useFinancasStore.getState().adicionar(entry('novo'))
    useFixasStore.getState().adicionar({ descricao: 'Aluguel', valor: 1500, dia: 10 })
    window.dispatchEvent(new Event('pagehide'))
    await vi.advanceTimersByTimeAsync(60000)

    expect(api.enviarDado).not.toHaveBeenCalled()
    expect(useFinancasStore.getState().lancamentos).toHaveLength(1)
    expect(localStorage.getItem(`${FIXED_KEY}:u1`)).toContain('Aluguel')
    expect(localStorage.getItem(MARKS)).toBeNull()
  })

  it('os dados continuam no aparelho na próxima abertura', async () => {
    await usarDadosDoUsuario(1)
    useFinancasStore.getState().adicionar(entry('a'))
    await usarDadosDoUsuario(null)
    await usarDadosDoUsuario(1)
    expect(useFinancasStore.getState().lancamentos).toHaveLength(1)
  })

  it('não envia pendências deixadas pela versão anterior', async () => {
    localStorage.setItem(DEVICE, stored('pendente'))
    localStorage.setItem(MARKS, JSON.stringify({ [KEY]: 'enviar' }))
    await usarDadosDoUsuario(1)
    window.dispatchEvent(new Event('online'))
    await vi.advanceTimersByTimeAsync(60000)

    expect(api.enviarDado).not.toHaveBeenCalled()
    expect(ids()).toEqual(['pendente'])
    expect(localStorage.getItem(MARKS)).toBeNull()
  })

  it('dados de antes do login são adotados sem subir ao servidor', async () => {
    localStorage.setItem(KEY, stored('legado'))
    await usarDadosDoUsuario(1, { adotarAntigos: true })
    await vi.advanceTimersByTimeAsync(60000)

    expect(ids()).toEqual(['legado'])
    expect(localStorage.getItem(KEY)).toBeNull()
    expect(api.enviarDado).not.toHaveBeenCalled()
  })
})

describe('trazer para o aparelho a cópia que estava na conta', () => {
  it('copia quando o aparelho está vazio e só então apaga da conta', async () => {
    api.buscarDados.mockResolvedValue({ [KEY]: stored('conta') })
    api.apagarDado.mockImplementation(async () => {
      expect(idsOf(localStorage.getItem(DEVICE))).toEqual(['conta'])
    })
    await usarDadosDoUsuario(1)
    await vi.advanceTimersByTimeAsync(0)

    expect(ids()).toEqual(['conta'])
    expect(api.apagarDado).toHaveBeenCalledWith(KEY)
    expect(api.enviarDado).not.toHaveBeenCalled()
    expect(localStorage.getItem(MARKS)).toBeNull()
  })

  it('sem alteração pendente, vale a versão da conta', async () => {
    localStorage.setItem(DEVICE, stored('cache-velho'))
    api.buscarDados.mockResolvedValue({ [KEY]: stored('conta') })
    await usarDadosDoUsuario(1)
    expect(ids()).toEqual(['conta'])
    expect(api.apagarDado).toHaveBeenCalledWith(KEY)
  })

  it('com alteração pendente, junta as duas pelo id', async () => {
    localStorage.setItem(DEVICE, stored('comum', 'so-aparelho'))
    localStorage.setItem(MARKS, JSON.stringify({ [KEY]: 'enviar' }))
    api.buscarDados.mockResolvedValue({ [KEY]: stored('comum', 'so-conta') })
    await usarDadosDoUsuario(1)
    await vi.advanceTimersByTimeAsync(0)

    expect(ids()).toEqual(['comum', 'so-aparelho', 'so-conta'])
    expect(idsOf(localStorage.getItem(DEVICE))).toEqual(ids())
    expect(api.apagarDado).toHaveBeenCalledWith(KEY)
  })

  it('sem cópia na conta, mantém a do aparelho e não apaga nada', async () => {
    localStorage.setItem(DEVICE, stored('aparelho'))
    await usarDadosDoUsuario(1)
    expect(ids()).toEqual(['aparelho'])
    expect(api.apagarDado).not.toHaveBeenCalled()
  })

  it('com o servidor fora do ar, usa o aparelho e junta quando ele responder', async () => {
    localStorage.setItem(DEVICE, stored('aparelho'))
    api.buscarDados.mockRejectedValueOnce(networkError())
    await usarDadosDoUsuario(1)
    expect(ids()).toEqual(['aparelho'])
    useFinancasStore.setState((s) => ({ lancamentos: [...s.lancamentos, entry('offline')] }))

    api.buscarDados.mockResolvedValue({ [KEY]: stored('conta') })
    window.dispatchEvent(new Event('online'))
    await vi.advanceTimersByTimeAsync(0)

    expect(ids()).toEqual(['aparelho', 'offline', 'conta'])
    expect(api.apagarDado).toHaveBeenCalledWith(KEY)
    expect(api.enviarDado).not.toHaveBeenCalled()
  })

  it('com o servidor fora do ar e sem edição, vale a versão da conta quando ele responder', async () => {
    localStorage.setItem(DEVICE, stored('cache-velho'))
    api.buscarDados.mockRejectedValueOnce(networkError())
    await usarDadosDoUsuario(1)

    api.buscarDados.mockResolvedValue({ [KEY]: stored('conta') })
    window.dispatchEvent(new Event('online'))
    await vi.advanceTimersByTimeAsync(0)

    expect(ids()).toEqual(['conta'])
  })

  it('se não conseguir gravar no aparelho, mostra os dados e mantém a cópia da conta', async () => {
    api.buscarDados.mockResolvedValue({ [KEY]: stored('conta') })
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('cheio')
    })
    await usarDadosDoUsuario(1)
    await vi.advanceTimersByTimeAsync(0)

    expect(ids()).toEqual(['conta'])
    expect(api.apagarDado).not.toHaveBeenCalled()
  })

  it('se a exclusão falhar, a próxima abertura tenta de novo sem perder o que foi feito', async () => {
    api.buscarDados.mockResolvedValue({ [KEY]: stored('conta') })
    api.apagarDado.mockRejectedValueOnce(networkError())
    await usarDadosDoUsuario(1)
    await vi.advanceTimersByTimeAsync(0)
    useFinancasStore.setState((s) => ({ lancamentos: [...s.lancamentos, entry('depois')] }))
    await usarDadosDoUsuario(null)

    await usarDadosDoUsuario(1)
    await vi.advanceTimersByTimeAsync(0)

    expect(ids()).toEqual(['conta', 'depois'])
    expect(api.apagarDado).toHaveBeenCalledTimes(2)
    expect(localStorage.getItem(MARKS)).toBeNull()
  })

  it('cópia ilegível na conta não substitui a do aparelho nem é apagada', async () => {
    localStorage.setItem(DEVICE, stored('aparelho'))
    localStorage.setItem(MARKS, JSON.stringify({ [KEY]: 'local' }))
    api.buscarDados.mockResolvedValue({ [KEY]: 'quebrado' })
    await usarDadosDoUsuario(1)

    expect(ids()).toEqual(['aparelho'])
    expect(api.apagarDado).not.toHaveBeenCalled()
  })

  it('apagar o dado também apaga a cópia da conta', async () => {
    api.buscarDados.mockRejectedValueOnce(networkError())
    await usarDadosDoUsuario(1)
    useFinancasStore.persist.clearStorage()

    api.buscarDados.mockResolvedValue({ [KEY]: stored('conta') })
    window.dispatchEvent(new Event('online'))
    await vi.advanceTimersByTimeAsync(0)

    expect(localStorage.getItem(DEVICE)).toBeNull()
    expect(api.apagarDado).toHaveBeenCalledWith(KEY)
  })
})

describe('junção das duas versões', () => {
  it('repetidos ficam com o item do aparelho', () => {
    const device = JSON.stringify({ state: { lancamentos: [{ ...entry('a'), valor: 99 }] }, version: 1 })
    const merged = JSON.parse(mergeStoredValues(device, stored('a')) ?? '')
    expect(merged.state.lancamentos).toEqual([{ ...entry('a'), valor: 99 }])
  })

  it('aparelho ilegível usa a conta; conta ilegível não junta', () => {
    expect(mergeStoredValues('x', stored('a'))).toBe(stored('a'))
    expect(mergeStoredValues(stored('a'), 'x')).toBeNull()
  })
})
