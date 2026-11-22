import { beforeEach, describe, expect, it, vi } from 'vitest'

let proximoId = 100
const post = vi.fn(async () => ({ data: { id: proximoId++ } }))
const patch = vi.fn(async () => ({ data: {} }))
const apagar = vi.fn(async () => ({}))
vi.mock('../api/client', () => ({ api: { post: (...a: unknown[]) => post(...(a as [])), patch: (...a: unknown[]) => patch(...(a as [])), delete: (...a: unknown[]) => apagar(...(a as [])) } }))
vi.mock('../widgets/registro', () => ({ WIDGETS: new Proxy({}, { get: () => ({ titulo: 'x', icone: null, descricao: '', categoria: 'conteudo', w: 4, h: 4, Componente: () => null }) }) }))

import { useBlocosStore } from '../stores/blocosStore'
import { useContatosStore } from '../stores/contatosStore'
import { useEventosStore } from '../stores/eventosStore'
import { useFinancasStore } from '../stores/financasStore'
import { useGuiasStore } from '../stores/guiasStore'
import { useKanbanStore, useMatrizStore } from '../stores/quadrosStore'
import { useTabelasStore } from '../stores/tabelasStore'
import { useCodigosStore } from '../widgets/Codigo'
import { aplicarSeed, limparSeed } from './seed'

describe('seed de desenvolvimento', () => {
  beforeEach(() => {
    localStorage.clear()
    proximoId = 100
    post.mockClear()
    patch.mockClear()
    apagar.mockClear()
    useGuiasStore.setState(useGuiasStore.getInitialState(), true)
    const stores = [useBlocosStore, useContatosStore, useEventosStore, useFinancasStore, useKanbanStore, useMatrizStore, useTabelasStore, useCodigosStore]
    for (const s of stores as unknown as { setState: (e: never, substituir: true) => void; getInitialState: () => never }[]) s.setState(s.getInitialState(), true)
  })

  it('os dados não carregam marca no texto: a identificação é pelo registro de ids', async () => {
    await aplicarSeed()
    const tudo = JSON.stringify([useTabelasStore.getState().tabelas, useKanbanStore.getState().quadros, useMatrizStore.getState().matrizes, useFinancasStore.getState().lancamentos])
    expect(tudo).not.toMatch(/exemplo/i)
    expect((post.mock.calls[0] as unknown as [string, { titulo: string }])[1].titulo).not.toMatch(/exemplo/i)
    expect(JSON.parse(localStorage.getItem('handyplan-dev-seed') ?? '{}').guias).toHaveLength(4)
  })

  it('cria as guias de exemplo, preenche os widgets e as tarefas', async () => {
    const antes = useGuiasStore.getState().guias.map((g) => g.nome)
    const ativa = useGuiasStore.getState().ativa
    const msg = await aplicarSeed()
    const nomes = useGuiasStore.getState().guias.map((g) => g.nome)
    expect(msg).toMatch(/^Pronto/)
    expect(nomes.slice(antes.length)).toEqual(['Tabelas', 'Contatos', 'Listas', 'Códigos'])
    expect(useGuiasStore.getState().ativa).toBe(ativa)
    expect(useGuiasStore.getState().editando).toBe(false)
    expect(Object.keys(useTabelasStore.getState().tabelas)).toHaveLength(1)
    expect(Object.keys(useCodigosStore.getState().porWidget)).toHaveLength(3)
    expect(Object.values(useContatosStore.getState().listas)[0]).toHaveLength(6)
    expect(useFinancasStore.getState().lancamentos.length).toBeGreaterThan(50)
    expect(post).toHaveBeenCalledTimes(20)
    expect(patch).toHaveBeenCalled()
    // o seed não roda duas vezes em cima do que já criou
    expect(await aplicarSeed()).toMatch(/já foi aplicado/)
  })

  it('limpar desfaz só o que o seed criou, e deixa o que já era do usuário', async () => {
    useFinancasStore.getState().adicionar({ tipo: 'despesa', categoria: 'Lazer', descricao: 'Meu gasto real', valor: 10, data: '2026-11-01' })
    useEventosStore.getState().salvar({ titulo: 'Meu evento real', inicio: '2026-11-01T10:00:00.000Z', fim: '2026-11-01T11:00:00.000Z', cor: '#fff' })
    const guiasAntes = useGuiasStore.getState().guias.map((g) => g.nome)
    await aplicarSeed()
    const msg = await limparSeed()
    expect(msg).toBe('Dados de exemplo removidos.')
    expect(useGuiasStore.getState().guias.map((g) => g.nome)).toEqual(guiasAntes)
    expect(useGuiasStore.getState().lixeira).toHaveLength(0)
    expect(useFinancasStore.getState().lancamentos.map((l) => l.descricao)).toEqual(['Meu gasto real'])
    expect(useEventosStore.getState().eventos.map((e) => e.titulo)).toEqual(['Meu evento real'])
    expect(Object.keys(useTabelasStore.getState().tabelas)).toHaveLength(0)
    expect(apagar).toHaveBeenCalledTimes(20)
    expect(localStorage.getItem('handyplan-dev-seed')).toBeNull()
  })

  it('não sobrescreve dado real: um widget que já tem conteúdo fica como está', async () => {
    const guia = useGuiasStore.getState().guias[0]
    const id = useGuiasStore.getState().adicionarWidget(guia.id, 'lista', 4, 4)!.id
    useBlocosStore.getState().definir('listas', id, [{ id: 'a', texto: 'Item real', feito: false }])
    await aplicarSeed()
    expect(useBlocosStore.getState().listas[id]).toEqual([{ id: 'a', texto: 'Item real', feito: false }])
  })
})
