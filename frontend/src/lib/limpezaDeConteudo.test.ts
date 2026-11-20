import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useDiagramasStore } from '../stores/diagramasStore'
import { useGuiasStore } from '../stores/guiasStore'
import { useTabelasStore } from '../stores/tabelasStore'
import { useKanbanStore } from '../stores/quadrosStore'
import { usarDadosDoUsuario, removerConteudoDosWidgets } from './armazenamentoUsuario'
import { iniciarLimpezaDeConteudo } from './limpezaDeConteudo'
import { quadroPadrao } from './kanban'
import { tabelaPadrao } from './tabela'
vi.mock('../api/dados', async (importarOriginal) => ({  ...(await importarOriginal<typeof import('../api/dados')>()),  buscarDados: vi.fn().mockResolvedValue({}),  enviarDado: vi.fn().mockResolvedValue(undefined),  apagarDado: vi.fn().mockResolvedValue(undefined),}))

describe('conteúdo dos widgets removidos', () => {
  let parar = () => {}
  beforeEach(async () => {
    localStorage.clear()
    await usarDadosDoUsuario(99)
    useGuiasStore.setState(useGuiasStore.getInitialState(), true)
    parar = iniciarLimpezaDeConteudo()
  })
  afterEach(() => parar())

  it('tira dos stores só o conteúdo dos ids pedidos', () => {
    useTabelasStore.getState().definir('w1', tabelaPadrao())
    useTabelasStore.getState().definir('w2', tabelaPadrao())
    useDiagramasStore.getState().definir('w1', 'flowchart LR\n A-->B')
    removerConteudoDosWidgets(new Set(['w1']))
    expect(Object.keys(useTabelasStore.getState().tabelas)).toEqual(['w2'])
    expect(useDiagramasStore.getState().codigos).toEqual({})
  })

  it('remover o widget da guia apaga o que ele guardava; os outros ficam', () => {
    const s = useGuiasStore.getState()
    const guia = useGuiasStore.getState().guias[0]
    const a = s.adicionarWidget(guia.id, 'tabela', 4, 4)!.id
    const b = s.adicionarWidget(guia.id, 'kanban', 4, 4)!.id
    useTabelasStore.getState().definir(a, tabelaPadrao())
    useKanbanStore.getState().definir(b, quadroPadrao())
    useGuiasStore.getState().removerWidget(guia.id, a)
    expect(useTabelasStore.getState().tabelas[a]).toBeUndefined()
    expect(useKanbanStore.getState().quadros[b]).toBeDefined()
  })

  it('guia na lixeira guarda o conteúdo; apagar de vez o leva', () => {
    const guia = useGuiasStore.getState().guias[0]
    const w = useGuiasStore.getState().adicionarWidget(guia.id, 'tabela', 4, 4)!.id
    useTabelasStore.getState().definir(w, tabelaPadrao())
    useGuiasStore.getState().excluirGuia(guia.id)
    expect(useTabelasStore.getState().tabelas[w]).toBeDefined()
    useGuiasStore.getState().apagarDaLixeira(guia.id)
    expect(useTabelasStore.getState().tabelas[w]).toBeUndefined()
  })
})
