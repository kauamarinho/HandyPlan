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

  it('restaurar uma área livre mantém o bloco inicial menor, e uma guia comum ocupa a tela toda', () => {
    const s = useGuiasStore.getState()
    s.criarAreaLivre()
    const id = useGuiasStore.getState().ativa
    useGuiasStore.getState().adicionarWidgetEm(id, 'lista', 4, 4, 1, 0)
    useGuiasStore.getState().restaurarGuia(id)
    const livre = useGuiasStore.getState().guias.find((g) => g.id === id)!
    expect(livre.widgets).toHaveLength(1)
    expect(livre.widgets[0]).toMatchObject({ tipo: 'texto', w: 0.4, h: 0.45 })
    const notas = useGuiasStore.getState().guias.find((g) => g.nome === 'Notas')!
    useGuiasStore.getState().restaurarGuia(notas.id)
    expect(useGuiasStore.getState().guias.find((g) => g.id === notas.id)!.widgets[0]).toMatchObject({ w: 1, h: 1 })
  })

  it('ligar o modo livre numa guia comum a leva para "Modo livre" e desligar a devolve para "Guias"', () => {
    const notas = useGuiasStore.getState().guias.find((g) => g.nome === 'Notas')!
    const widgets = notas.widgets
    const nomes = (livres: boolean) =>
      useGuiasStore.getState().guias.filter((g) => !!g.livre === livres).map((g) => g.nome)

    useGuiasStore.getState().definirModoLivre(notas.id, true)
    expect(nomes(true)).toEqual(['Notas'])
    expect(nomes(false)).not.toContain('Notas')

    useGuiasStore.getState().definirModoLivre(notas.id, false)
    const volta = useGuiasStore.getState().guias.find((g) => g.id === notas.id)!
    expect(nomes(false)).toContain('Notas')
    expect(volta.livre).toBeFalsy()
    expect(volta.convertida).toBeUndefined()
    expect(volta.widgets).toEqual(widgets)
  })

  it('o modo livre não mexe numa área livre de nascença', () => {
    useGuiasStore.getState().criarAreaLivre()
    const id = useGuiasStore.getState().ativa
    useGuiasStore.getState().definirModoLivre(id, false)
    expect(useGuiasStore.getState().guias.find((g) => g.id === id)?.livre).toBe(true)
  })

  it('restaurar uma guia comum com modo livre ligado devolve o modelo inteiro', () => {
    const notas = useGuiasStore.getState().guias.find((g) => g.nome === 'Notas')!
    useGuiasStore.getState().definirModoLivre(notas.id, true)
    useGuiasStore.getState().restaurarGuia(notas.id)
    expect(useGuiasStore.getState().guias.find((g) => g.id === notas.id)!.widgets[0]).toMatchObject({ w: 1, h: 1 })
  })

  it('restaurar o padrão mantém a guia no modo livre (o zoom volta a 100% na tela)', () => {
    const notas = useGuiasStore.getState().guias.find((g) => g.nome === 'Notas')!
    useGuiasStore.getState().definirModoLivre(notas.id, true)
    useGuiasStore.getState().restaurarGuia(notas.id)
    const depois = useGuiasStore.getState().guias.find((g) => g.id === notas.id)!
    expect(depois.livre).toBe(true)
    expect(depois.convertida).toBe(true)
    useGuiasStore.getState().criarAreaLivre()
    const area = useGuiasStore.getState().ativa
    useGuiasStore.getState().restaurarGuia(area)
    expect(useGuiasStore.getState().guias.find((g) => g.id === area)?.livre).toBe(true)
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
