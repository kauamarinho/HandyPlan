import { describe, expect, it } from 'vitest'
import { usarDadosDoUsuario } from '../lib/armazenamentoUsuario'
import { telasDe, useGuiasStore, type Guia, type ModeloId, type TipoWidget } from './guiasStore'

const w = (tipo: TipoWidget, x: number, y: number, ww: number, h: number) => ({ id: `${tipo}-${x}-${y}`, tipo, x, y, w: ww, h })
const guia = (nome: string, modelo: ModeloId, widgets: Guia['widgets']): Guia => ({ id: `g-${nome}`, nome, modelo, widgets })

describe('migração das guias para a versão 6', () => {
  it('tira Início, Listas e Catálogo; deixa o Handy sozinho; cria Gráficos; põe o gasto de hoje e da semana em Finanças', async () => {
    const antigas: Guia[] = [
      guia('Início', 'inicio', [w('calendario', 0, 0, 0.33, 0.5)]),
      guia('Planejamento', 'planejamento', [w('programacao', 0, 0, 1, 0.5)]),
      guia('Anotações', 'anotacoes', [w('notas', 0, 0, 1, 1)]),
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

    expect(guias.map((g) => g.nome)).toEqual(['Planejamento', 'Anotações', 'Handy', 'Finanças', 'Meus estudos', 'Gráficos'])
    // a guia ativa era a Catálogo, que saiu: passa para a primeira
    expect(guias.some((g) => g.id === ativa)).toBe(true)

    expect(guias.find((g) => g.nome === 'Handy')!.widgets.map((x) => x.tipo)).toEqual(['handy'])
    expect(guias.find((g) => g.nome === 'Gráficos')!.widgets.map((x) => x.tipo).sort()).toEqual(['atividades', 'diasAtivos'])

    const fin = guias.find((g) => g.nome === 'Finanças')!
    const tipos = fin.widgets.map((x) => x.tipo)
    expect(tipos).toEqual(expect.arrayContaining(['finResumo', 'finLancamentos', 'finDia', 'finSemana']))
    // os dois novos entram abaixo do que já existia, sem cobrir nada
    const novos = fin.widgets.filter((x) => x.tipo === 'finDia' || x.tipo === 'finSemana')
    for (const n of novos) for (const o of fin.widgets) if (o !== n) expect(n.y >= o.y + o.h - 1e-6 || o.y >= n.y + n.h - 1e-6 || n.x >= o.x + o.w - 1e-6 || o.x >= n.x + n.w - 1e-6).toBe(true)
    expect(telasDe(fin)).toBe(2)
  })
})
