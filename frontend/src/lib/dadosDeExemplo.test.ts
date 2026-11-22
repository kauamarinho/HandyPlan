import { beforeEach, describe, expect, it, vi } from 'vitest'

let proximoId = 100
let tarefasExistentes: unknown[] = []
const get = vi.fn(async () => ({ data: tarefasExistentes }))
const post = vi.fn(async () => ({ data: { id: proximoId++ } }))
const patch = vi.fn(async () => ({ data: {} }))
const apagar = vi.fn(async () => ({}))
vi.mock('../api/client', () => ({
  api: { get: (...a: unknown[]) => get(...(a as [])), post: (...a: unknown[]) => post(...(a as [])), patch: (...a: unknown[]) => patch(...(a as [])), delete: (...a: unknown[]) => apagar(...(a as [])) },
}))
const aviso = vi.fn()
vi.mock('sonner', () => ({ toast: { info: (...a: unknown[]) => aviso(...a), error: vi.fn() } }))
vi.mock('../widgets/registro', () => ({ WIDGETS: new Proxy({}, { get: () => ({ titulo: 'x', icone: null, descricao: '', categoria: 'conteudo', w: 4, h: 4, Componente: () => null }) }) }))

import { useBlocosStore } from '../stores/blocosStore'
import { useContatosStore } from '../stores/contatosStore'
import { useDiagramasStore } from '../stores/diagramasStore'
import { useEventosStore } from '../stores/eventosStore'
import { useExemplosStore } from '../stores/exemplosStore'
import { useFinancasStore } from '../stores/financasStore'
import { useFixasStore } from '../stores/fixasStore'
import { useGuiasStore } from '../stores/guiasStore'
import { useKanbanStore, useMatrizStore } from '../stores/quadrosStore'
import { useTabelasStore } from '../stores/tabelasStore'
import { useTextosStore } from '../stores/textosStore'
import { useCodigosStore } from '../widgets/Codigo'
import { aplicarDadosDeExemplo, gerirDadosDeExemplo, removerDadosDeExemplo } from './dadosDeExemplo'

const zerar = (s: unknown) => (s as { setState: (e: never, substituir: true) => void; getInitialState: () => never }).setState((s as { getInitialState: () => never }).getInitialState(), true)
const nomesDasGuias = () => useGuiasStore.getState().guias.map((g) => g.nome)

describe('dados de exemplo (visitante)', () => {
  beforeEach(() => {
    proximoId = 100
    tarefasExistentes = []
    for (const m of [get, post, patch, apagar, aviso]) m.mockClear()
    zerar(useGuiasStore)
    for (const s of [useBlocosStore, useContatosStore, useDiagramasStore, useEventosStore, useExemplosStore, useFinancasStore, useFixasStore, useKanbanStore, useMatrizStore, useTabelasStore, useTextosStore, useCodigosStore]) zerar(s)
  })

  it('cria as guias, preenche os widgets e as tarefas, e guarda o registro', async () => {
    const antes = nomesDasGuias()
    const ativa = useGuiasStore.getState().ativa
    await aplicarDadosDeExemplo()
    expect(nomesDasGuias().slice(antes.length)).toEqual(['Tabelas', 'Contatos', 'Listas', 'Códigos'])
    expect(useGuiasStore.getState().ativa).toBe(ativa)
    expect(useGuiasStore.getState().editando).toBe(false)
    expect(Object.keys(useTabelasStore.getState().tabelas)).toHaveLength(1)
    expect(Object.keys(useCodigosStore.getState().porWidget)).toHaveLength(3)
    expect(Object.values(useContatosStore.getState().listas)[0]).toHaveLength(6)
    expect(useFinancasStore.getState().lancamentos.length).toBeGreaterThan(50)
    expect(post).toHaveBeenCalledTimes(20)
    const r = useExemplosStore.getState().registro!
    expect(r.guias).toHaveLength(4)
    expect(r.tarefas).toHaveLength(20)
    // sem marca no texto: a identificação é só pelo registro
    expect(JSON.stringify([useTabelasStore.getState().tabelas, useFinancasStore.getState().lancamentos])).not.toMatch(/exemplo/i)
    // não roda duas vezes em cima do que já criou
    await aplicarDadosDeExemplo()
    expect(post).toHaveBeenCalledTimes(20)
  })

  it('remover desfaz só o que foi criado e deixa o que já era do usuário', async () => {
    useFinancasStore.getState().adicionar({ tipo: 'despesa', categoria: 'Lazer', descricao: 'Meu gasto real', valor: 10, data: '2026-11-01' })
    useEventosStore.getState().salvar({ titulo: 'Meu evento real', inicio: '2026-11-01T10:00:00.000Z', fim: '2026-11-01T11:00:00.000Z', cor: '#fff' })
    const guiasAntes = nomesDasGuias()
    await aplicarDadosDeExemplo()
    expect(await removerDadosDeExemplo()).toBe(true)
    expect(nomesDasGuias()).toEqual(guiasAntes)
    expect(useGuiasStore.getState().lixeira).toHaveLength(0)
    expect(useFinancasStore.getState().lancamentos.map((l) => l.descricao)).toEqual(['Meu gasto real'])
    expect(useEventosStore.getState().eventos.map((e) => e.titulo)).toEqual(['Meu evento real'])
    expect(Object.keys(useTabelasStore.getState().tabelas)).toHaveLength(0)
    expect(apagar).toHaveBeenCalledTimes(20)
    expect(useExemplosStore.getState().registro).toBeNull()
  })

  it('não sobrescreve dado real: um widget que já tem conteúdo fica como está', async () => {
    const guia = useGuiasStore.getState().guias[0]
    const id = useGuiasStore.getState().adicionarWidget(guia.id, 'lista', 4, 4)!.id
    useBlocosStore.getState().definir('listas', id, [{ id: 'a', texto: 'Item real', feito: false }])
    await aplicarDadosDeExemplo()
    expect(useBlocosStore.getState().listas[id]).toEqual([{ id: 'a', texto: 'Item real', feito: false }])
  })

  describe('gerirDadosDeExemplo', () => {
    it('visitante novo e vazio ganha os exemplos, com aviso, uma vez só', async () => {
      const mudou = vi.fn()
      await gerirDadosDeExemplo(true, mudou)
      expect(useExemplosStore.getState().decidido).toBe(true)
      expect(useExemplosStore.getState().registro).not.toBeNull()
      expect(mudou).toHaveBeenCalledTimes(1)
      expect(aviso).toHaveBeenCalledTimes(1)
      await gerirDadosDeExemplo(true, mudou)
      expect(post).toHaveBeenCalledTimes(20)
    })

    it('depois de remover, não volta a aplicar', async () => {
      await gerirDadosDeExemplo(true, vi.fn())
      await removerDadosDeExemplo()
      await gerirDadosDeExemplo(true, vi.fn())
      expect(useExemplosStore.getState().registro).toBeNull()
      expect(post).toHaveBeenCalledTimes(20)
    })

    it('o botão do aviso remove os exemplos', async () => {
      const mudou = vi.fn()
      await gerirDadosDeExemplo(true, mudou)
      const { action } = aviso.mock.calls[0][1] as { action: { onClick: () => void } }
      action.onClick()
      await vi.waitFor(() => expect(useExemplosStore.getState().registro).toBeNull())
      expect(nomesDasGuias()).not.toContain('Tabelas')
    })

    it('visitante que já tem tarefas (ou dados) não recebe nada, e não pergunta de novo', async () => {
      tarefasExistentes = [{ id: 1 }]
      await gerirDadosDeExemplo(true, vi.fn())
      expect(useExemplosStore.getState().registro).toBeNull()
      expect(useExemplosStore.getState().decidido).toBe(true)
      expect(nomesDasGuias()).not.toContain('Tabelas')
      expect(post).not.toHaveBeenCalled()
    })

    it('ao deixar de ser visitante, os exemplos são removidos', async () => {
      await gerirDadosDeExemplo(true, vi.fn())
      const mudou = vi.fn()
      await gerirDadosDeExemplo(false, mudou)
      expect(useExemplosStore.getState().registro).toBeNull()
      expect(nomesDasGuias()).not.toContain('Tabelas')
      expect(apagar).toHaveBeenCalledTimes(20)
      expect(mudou).toHaveBeenCalledTimes(1)
    })

    it('conta que nunca teve exemplos fica como está', async () => {
      await gerirDadosDeExemplo(false, vi.fn())
      expect(post).not.toHaveBeenCalled()
      expect(apagar).not.toHaveBeenCalled()
      expect(useExemplosStore.getState().decidido).toBe(false)
    })
  })
})
