import { beforeEach, describe, expect, it } from 'vitest'
import { telasDe, useGuiasStore, type Geometria } from './guiasStore'

const sobrepoe = (a: Geometria, b: Geometria) => a.x < b.x + b.w - 1e-6 && a.x + a.w > b.x + 1e-6 && a.y < b.y + b.h - 1e-6 && a.y + a.h > b.y + 1e-6

describe('guia com mais de uma tela', () => {
  beforeEach(() => {
    useGuiasStore.setState(useGuiasStore.getInitialState(), true)
    useGuiasStore.getState().criarGuia('Teste', 'branco')
  })
  const guia = () => useGuiasStore.getState().guias.find((g) => g.nome === 'Teste')!

  it('cheia, a guia ganha uma tela abaixo e o widget novo não cobre nenhum outro', () => {
    const { adicionarWidget } = useGuiasStore.getState()
    // 4 widgets de 6×6 enchem a primeira tela (grade 12×12)
    for (let i = 0; i < 4; i++) expect(adicionarWidget(guia().id, 'lista', 6, 6)?.abaixo).toBe(false)
    expect(telasDe(guia())).toBe(1)

    const r = adicionarWidget(guia().id, 'calendario', 6, 7)
    expect(r?.abaixo).toBe(true)
    expect(telasDe(guia())).toBe(2)
    const novo = guia().widgets.find((w) => w.id === r?.id)!
    expect(novo.y).toBeGreaterThanOrEqual(1)
    for (const outro of guia().widgets) if (outro.id !== novo.id) expect(sobrepoe(novo, outro)).toBe(false)
  })

  it('a altura acompanha os widgets: arrastar um para baixo cria a tela, tirá-lo de lá a remove', () => {
    const { adicionarWidget, definirGeometria } = useGuiasStore.getState()
    const r = adicionarWidget(guia().id, 'lista', 6, 6)!
    definirGeometria(guia().id, r.id, { x: 0, y: 1.4, w: 0.5, h: 0.5 })
    expect(telasDe(guia())).toBe(2)
    definirGeometria(guia().id, r.id, { x: 0, y: 0, w: 0.5, h: 0.5 })
    expect(telasDe(guia())).toBe(1)
  })

  it('o Handy fica sozinho e as guias padrão enxutas são Planejamento, Handy, Finanças e Gráficos', () => {
    const nomes = useGuiasStore.getInitialState().guias.map((g) => g.nome)
    expect(nomes).toEqual(['Planejamento', 'Handy', 'Finanças', 'Gráficos'])
    const handy = useGuiasStore.getInitialState().guias.find((g) => g.modelo === 'handy')!
    expect(handy.widgets.map((w) => w.tipo)).toEqual(['handy'])
    const graficos = useGuiasStore.getInitialState().guias.find((g) => g.modelo === 'graficos')!
    // todos os tipos de gráfico aparecem na guia: colunas, barras, rosca, linha e radar
    expect(new Set(graficos.widgets.map((w) => w.opcoes?.grafico))).toEqual(new Set(['barras', 'rosca', 'colunas', 'linha', 'radar']))
    // Finanças traz o gasto de hoje e da semana, abaixo da primeira tela
    const fin = useGuiasStore.getInitialState().guias.find((g) => g.modelo === 'financas')!
    // o mesmo widget de despesas, um no dia e outro na semana
    expect(fin.widgets.filter((w) => w.tipo === 'finDia').map((w) => w.opcoes?.periodo)).toEqual([undefined, 'semana'])
    expect(telasDe(fin)).toBe(2)
  })
})

describe('lixeira e favoritas', () => {
  beforeEach(() => {
    useGuiasStore.setState(useGuiasStore.getInitialState(), true)
    useGuiasStore.getState().criarGuia('Estudos', 'branco')
  })
  const estudos = () => useGuiasStore.getState().guias.find((g) => g.nome === 'Estudos')

  it('excluir manda para a lixeira com os widgets, e restaurar traz de volta', () => {
    const s = useGuiasStore.getState()
    s.adicionarWidget(estudos()!.id, 'lista', 4, 4)
    const id = estudos()!.id
    s.excluirGuia(id)
    expect(estudos()).toBeUndefined()
    expect(useGuiasStore.getState().lixeira.map((g) => g.nome)).toEqual(['Estudos'])

    useGuiasStore.getState().restaurarDaLixeira(id)
    expect(estudos()?.widgets).toHaveLength(1)
    expect(useGuiasStore.getState().lixeira).toHaveLength(0)
  })

  it('guia fixada não vai para a lixeira; apagar de vez some da lixeira', () => {
    const s = useGuiasStore.getState()
    const id = estudos()!.id
    s.alternarFixada(id)
    s.excluirGuia(id)
    expect(estudos()).toBeDefined()
    useGuiasStore.getState().alternarFixada(id)
    useGuiasStore.getState().excluirGuia(id)
    useGuiasStore.getState().apagarDaLixeira(id)
    expect(useGuiasStore.getState().lixeira).toHaveLength(0)
  })

  it('favoritar marca e desmarca a guia', () => {
    const id = estudos()!.id
    useGuiasStore.getState().alternarFavorita(id)
    expect(estudos()?.favorita).toBe(true)
    useGuiasStore.getState().alternarFavorita(id)
    expect(estudos()?.favorita).toBe(false)
  })
})
