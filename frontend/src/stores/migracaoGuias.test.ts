import { describe, expect, it } from 'vitest'
import { usarDadosDoUsuario } from '../lib/armazenamentoUsuario'
import { telasDe, useGuiasStore, type Guia, type ModeloId, type TipoWidget } from './guiasStore'

const w = (tipo: TipoWidget, x: number, y: number, ww: number, h: number) => ({ id: `${tipo}-${x}-${y}`, tipo, x, y, w: ww, h })
const guia = (nome: string, modelo: ModeloId, widgets: Guia['widgets']): Guia => ({ id: `g-${nome}`, nome, modelo, widgets })

describe('migração das guias', () => {
  it('tira Início, Listas, Catálogo, Anotações e a guia do Handy; cria Gráficos; põe o gasto de hoje e da semana em Finanças', async () => {
    const antigas: Guia[] = [
      guia('Início', 'inicio', [w('calendario', 0, 0, 0.33, 0.5)]),
      guia('Planejamento', 'planejamento', [w('programacao', 0, 0, 1, 0.5)]),
      guia('Anotações', 'anotacoes', [w('notas' as TipoWidget, 0, 0, 1, 1)]),
      guia('Handy', 'handy', [w('atividades', 0, 0, 0.5, 0.5), w('diasAtivos', 0, 0.5, 0.5, 0.5), w('handy', 0.5, 0, 0.5, 1)]),
      guia('Catálogo', 'catalogo', [w('calendario', 0, 0, 0.33, 0.25)]),
      guia('Listas', 'listas', [w('tarefasDiarias', 0, 0, 0.33, 1)]),
      guia('Finanças', 'financas', [w('finResumo', 0, 0, 1, 0.33), w('finLancamentos', 0, 0.33, 0.4, 0.67)]),
      // uma guia que a pessoa criou e renomeou: não é a padrão, então fica
      guia('Meus estudos', 'inicio', [w('texto', 0, 0, 1, 1)]),
    ]
    localStorage.setItem('handyplan-guias:u42', JSON.stringify({ state: { guias: antigas, ativa: 'g-Catálogo', tema: 'escuro' }, version: 5 }))

    await usarDadosDoUsuario(42)
    const { guias, ativa } = useGuiasStore.getState()

    // A guia Handy (só com o chat dele) também sai: na v11 o Handy virou aba fixa
    expect(guias.map((g) => g.nome)).toEqual(['Planejamento', 'Finanças', 'Meus estudos', 'Gráficos', 'Notas'])
    // a guia ativa era a Catálogo, que saiu: passa para a primeira
    expect(guias.some((g) => g.id === ativa)).toBe(true)
    expect(guias.find((g) => g.nome === 'Gráficos')!.widgets.length).toBeGreaterThanOrEqual(6)

    const fin = guias.find((g) => g.nome === 'Finanças')!
    const tipos = fin.widgets.map((x) => x.tipo)
    expect(tipos).toEqual(expect.arrayContaining(['finResumo', 'finLancamentos', 'finDia']))
    // as despesas de hoje e da semana: o mesmo widget, um no dia e outro na semana
    const novos = fin.widgets.filter((x) => x.tipo === 'finDia')
    expect(novos.map((x) => x.opcoes?.periodo)).toEqual([undefined, 'semana'])
    // os dois novos entram abaixo do que já existia, sem cobrir nada
    for (const n of novos) for (const o of fin.widgets) if (o !== n) expect(n.y >= o.y + o.h - 1e-6 || o.y >= n.y + n.h - 1e-6 || n.x >= o.x + o.w - 1e-6 || o.x >= n.x + n.w - 1e-6).toBe(true)
    expect(telasDe(fin)).toBe(2)
  })

  it('v8: os widgets de um período só viram o unificado, no período que mostravam e com o mesmo id', async () => {
    const antigo = (id: string, tipo: string, opcoes?: Record<string, string>) => ({ id, tipo: tipo as TipoWidget, x: 0, y: 0, w: 0.5, h: 0.5, opcoes })
    const antigas: Guia[] = [
      guia('Minha', 'branco', [antigo('a', 'tarefasSemanais'), antigo('b', 'finMes', { grafico: 'linha' }), antigo('c', 'finSemana'), antigo('d', 'tarefasDiarias')]),
    ]
    localStorage.setItem('handyplan-guias:u43', JSON.stringify({ state: { guias: antigas, ativa: 'g-Minha', tema: 'claro' }, version: 7 }))

    await usarDadosDoUsuario(43)
    const ws = useGuiasStore.getState().guias.find((g) => g.nome === 'Minha')!.widgets

    expect(ws.map((x) => [x.id, x.tipo, x.opcoes])).toEqual([
      ['a', 'tarefasDiarias', { periodo: 'semana' }],
      ['b', 'finDia', { grafico: 'linha', periodo: 'mes' }],
      ['c', 'finDia', { periodo: 'semana' }],
      ['d', 'tarefasDiarias', undefined],
    ])
  })

  it('v12: contas existentes ganham a aba Notas, só com o widget Texto, uma única vez', async () => {
    const antigas: Guia[] = [guia('Minha', 'branco', [])]
    localStorage.setItem('handyplan-guias:u44', JSON.stringify({ state: { guias: antigas, ativa: 'g-Minha', tema: 'claro' }, version: 11 }))

    await usarDadosDoUsuario(44)
    const notas = useGuiasStore.getState().guias.filter((g) => g.nome === 'Notas')
    expect(notas).toHaveLength(1)
    expect(notas[0].widgets.map((w) => w.tipo)).toEqual(['texto'])
    expect(useGuiasStore.getState().guias.map((g) => g.nome)).toEqual(['Minha', 'Notas'])
  })
})
