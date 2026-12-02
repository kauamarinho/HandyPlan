import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { PainelCelular } from '../components/layout/painel/PainelCelular'
import { usarDadosDoUsuario } from '../lib/armazenamentoUsuario'
import { WIDGETS } from '../widgets/registro'
import { useGuiasStore, type Guia, type TipoWidget } from './guiasStore'
import { semWidgetsDesconhecidos, TIPOS_WIDGET } from './tiposDeWidget'

const w = (id: string, tipo: string) => ({ id, tipo: tipo as TipoWidget, x: 0, y: 0, w: 0.5, h: 0.5 })

describe('widget removido em guia salva', () => {
  it('o widget Assistente de IA (agentes) não existe mais, e o Code e o Handy continuam', () => {
    expect(Object.keys(WIDGETS)).not.toContain('agentes')
    expect(Object.keys(WIDGETS)).toEqual(expect.arrayContaining(['codigo', 'handy']))
    // a lista de tipos que a carga aceita é a mesma do registro dos widgets
    expect([...TIPOS_WIDGET].sort()).toEqual(Object.keys(WIDGETS).sort())
  })

  it('carrega uma guia salva com o widget agentes: ele some, as setas dele também, e o resto abre', async () => {
    const salvas: Guia[] = [
      {
        id: 'g-Minha',
        nome: 'Minha',
        modelo: 'branco',
        widgets: [w('a1', 'agentes'), w('c1', 'codigo'), w('t1', 'texto')],
        conexoes: [
          { id: 's1', de: 'a1', para: 't1' },
          { id: 's2', de: 't1', para: 'c1' },
        ],
      },
    ]
    const lixeira = [{ id: 'g-Velha', nome: 'Velha', modelo: 'branco', widgets: [w('a2', 'agentes'), w('l1', 'lista')], excluidaEm: new Date().toISOString() }]
    localStorage.setItem('handyplan-guias:u45', JSON.stringify({ state: { guias: salvas, ativa: 'g-Minha', tema: 'claro', lixeira }, version: 13 }))

    await usarDadosDoUsuario(45)
    const estado = useGuiasStore.getState()
    const minha = estado.guias.find((g) => g.id === 'g-Minha')!

    expect(minha.widgets.map((x) => x.id)).toEqual(['c1', 't1'])
    expect(minha.conexoes?.map((c) => c.id)).toEqual(['s2'])
    expect(estado.lixeira[0].widgets.map((x) => x.id)).toEqual(['l1'])

    // A guia carregada abre: sem o filtro, o tipo sem registro derruba o painel (WIDGETS['agentes'] é undefined)
    render(<PainelCelular widgets={minha.widgets} />)
    expect(screen.queryByText(/Assistente de IA/)).toBeNull()
  })
})

describe('semWidgetsDesconhecidos (guarda)', () => {
  const guia = (widgets: ReturnType<typeof w>[]) => ({ widgets, conexoes: [] as { de: string; para: string }[] })

  it.each([
    ['tipo removido do app', 'agentes'],
    ['tipo que nunca existiu', 'widgetQueNaoExiste'],
    ['tipo sem texto (null)', null],
    ['tipo numérico', 7],
  ])('descarta %s', (_caso, tipo) => {
    const [g] = semWidgetsDesconhecidos([guia([w('ok', 'texto'), { ...w('x', 'texto'), tipo: tipo as TipoWidget }])])
    expect(g.widgets.map((x) => x.id)).toEqual(['ok'])
  })

  it('guia só com tipos válidos volta igual, na mesma referência', () => {
    const valida = guia(TIPOS_WIDGET.map((t, i) => w(`v${i}`, t)))
    const [g] = semWidgetsDesconhecidos([valida])
    expect(g).toBe(valida)
    expect(g.widgets).toHaveLength(TIPOS_WIDGET.length)
  })
})
