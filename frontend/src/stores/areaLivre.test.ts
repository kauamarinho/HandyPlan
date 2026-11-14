import { beforeEach, describe, expect, it } from 'vitest'
import { useGuiasStore } from './guiasStore'

describe('áreas livres (o conjunto "Modo livre")', () => {
  beforeEach(() => useGuiasStore.setState(useGuiasStore.getInitialState(), true))

  it('cria uma área livre com um Texto, numera e abre', () => {
    const { criarAreaLivre } = useGuiasStore.getState()
    criarAreaLivre()
    criarAreaLivre()
    const livres = useGuiasStore.getState().guias.filter((g) => g.livre)
    expect(livres.map((g) => g.nome)).toEqual(['Área livre 1', 'Área livre 2'])
    expect(livres[0].widgets.map((w) => w.tipo)).toEqual(['texto'])
    expect(useGuiasStore.getState().ativa).toBe(livres[1].id)
  })

  it('as guias comuns continuam as mesmas, sem a marca de livre', () => {
    useGuiasStore.getState().criarAreaLivre()
    const comuns = useGuiasStore.getState().guias.filter((g) => !g.livre)
    expect(comuns.map((g) => g.nome)).toEqual(['Planejamento', 'Finanças', 'Gráficos', 'Notas'])
  })

  it('excluir uma área livre manda para a lixeira e restaurar a devolve como área livre', () => {
    const s = useGuiasStore.getState()
    s.criarAreaLivre()
    const id = useGuiasStore.getState().ativa
    s.excluirGuia(id)
    expect(useGuiasStore.getState().guias.some((g) => g.id === id)).toBe(false)
    useGuiasStore.getState().restaurarDaLixeira(id)
    expect(useGuiasStore.getState().guias.find((g) => g.id === id)?.livre).toBe(true)
  })

  it('ligar e desligar setas: conectar ignora repetidas e a si mesmo, e remover o widget remove a seta', () => {
    const s = useGuiasStore.getState()
    s.criarAreaLivre()
    const g = () => useGuiasStore.getState().guias.find((x) => x.id === useGuiasStore.getState().ativa)!
    const a = g().widgets[0].id
    const b = useGuiasStore.getState().adicionarWidgetEm(g().id, 'lista', 4, 4, 1, 0)!
    useGuiasStore.getState().conectar(g().id, a, b, 'direita', 'esquerda')
    useGuiasStore.getState().conectar(g().id, a, b)
    useGuiasStore.getState().conectar(g().id, a, a)
    expect(g().conexoes).toHaveLength(1)
    expect(g().conexoes?.[0]).toMatchObject({ de: a, para: b, ladoDe: 'direita', ladoPara: 'esquerda' })
    useGuiasStore.getState().removerWidget(g().id, b)
    expect(g().conexoes).toHaveLength(0)
  })
})
