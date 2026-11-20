import { describe, expect, it, vi } from 'vitest'
import { useEventosStore } from '../stores/eventosStore'
import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { armazenamentoDoUsuario, registrarStoreDoUsuario, usarDadosDoUsuario } from './armazenamentoUsuario'
vi.mock('../api/dados', async (importarOriginal) => ({  ...(await importarOriginal<typeof import('../api/dados')>()),  buscarDados: vi.fn().mockResolvedValue({}),  enviarDado: vi.fn().mockResolvedValue(undefined),  apagarDado: vi.fn().mockResolvedValue(undefined),}))

const evento = { titulo: 'Prova', inicio: '2026-11-05T12:00:00.000Z', fim: '2026-11-05T13:00:00.000Z', cor: '#2563eb' }

describe('dados locais por usuário', () => {
  it('cada usuário vê só os próprios eventos', async () => {
    await usarDadosDoUsuario(1)
    useEventosStore.getState().salvar(evento)
    expect(useEventosStore.getState().eventos).toHaveLength(1)

    await usarDadosDoUsuario(2)
    expect(useEventosStore.getState().eventos).toHaveLength(0)

    await usarDadosDoUsuario(1)
    expect(useEventosStore.getState().eventos.map((e) => e.titulo)).toEqual(['Prova'])
  })

  it('ao sair, nada fica em memória', async () => {
    await usarDadosDoUsuario(1)
    useEventosStore.getState().salvar(evento)
    await usarDadosDoUsuario(null)
    expect(useEventosStore.getState().eventos).toHaveLength(0)
  })

  it('a primeira conta com senha herda os dados de antes do login; visitante não', async () => {
    localStorage.setItem('handyplan-eventos', JSON.stringify({ state: { eventos: [{ id: 'a', ...evento }] }, version: 1 }))
    await usarDadosDoUsuario(9)
    expect(useEventosStore.getState().eventos).toHaveLength(0)

    await usarDadosDoUsuario(7, { adotarAntigos: true })
    expect(useEventosStore.getState().eventos).toHaveLength(1)
    expect(localStorage.getItem('handyplan-eventos')).toBeNull()
  })

  it('um store registrado depois do login carrega os dados do usuário (e não grava por cima)', async () => {
    // Simula um store que só é importado depois do login, na parte do app carregada sob demanda
    localStorage.setItem('handyplan-teste-tardio:u5', JSON.stringify({ state: { itens: ['salvo'] }, version: 1 }))
    await usarDadosDoUsuario(5)
    const useTardio = create<{ itens: string[] }>()(
      persist(() => ({ itens: [] as string[] }), { name: 'handyplan-teste-tardio', version: 1, storage: armazenamentoDoUsuario, skipHydration: true }),
    )
    registrarStoreDoUsuario(useTardio)
    await Promise.resolve()
    expect(useTardio.getState().itens).toEqual(['salvo'])
    expect(JSON.parse(localStorage.getItem('handyplan-teste-tardio:u5') ?? '{}').state.itens).toEqual(['salvo'])
  })
})
