import { describe, expect, it } from 'vitest'
import { curva, ladoMaisPerto, ladoOposto, ladosEntre, pontoDoLado, setaEntre, sugestoesPara, widgetEm } from './conexoes'

const a = { x: 0, y: 0, w: 0.4, h: 0.4 }
const direita = { x: 0.6, y: 0, w: 0.4, h: 0.4 }
const abaixo = { x: 0, y: 0.6, w: 0.4, h: 0.4 }

describe('setas entre widgets', () => {
  it('o meio de cada lado, em pixels do quadro', () => {
    expect(pontoDoLado(a, 'direita', 1000, 500)).toEqual({ x: 400, y: 100 })
    expect(pontoDoLado(a, 'baixo', 1000, 500)).toEqual({ x: 200, y: 200 })
  })

  it('liga pelos lados que se olham: lado a lado ou um sobre o outro', () => {
    expect(ladosEntre(a, direita, 1000, 500)).toEqual(['direita', 'esquerda'])
    expect(ladosEntre(direita, a, 1000, 500)).toEqual(['esquerda', 'direita'])
    expect(ladosEntre(a, abaixo, 1000, 500)).toEqual(['baixo', 'cima'])
  })

  it('a curva começa e termina nos lados e a ponta aponta para o destino', () => {
    const s = setaEntre(a, direita, 1000, 500)
    expect(s.inicio).toEqual({ x: 400, y: 100 })
    expect(s.fim).toEqual({ x: 600, y: 100 })
    expect(s.d.startsWith('M 400 100 C')).toBe(true)
    expect(s.direcao.x).toBeCloseTo(1)
    expect(s.meio.x).toBeCloseTo(500)
  })

  it('seta solta no ar também tem curva', () => {
    const s = curva({ x: 0, y: 0 }, 'direita', { x: 200, y: 80 }, null)
    expect(s.fim).toEqual({ x: 200, y: 80 })
    expect(Number.isFinite(s.direcao.x)).toBe(true)
  })

  it('acha o widget sob o ponto, ignorando o de origem e preferindo o de cima', () => {
    const ws = [
      { id: 'a', tipo: 'texto' as const, ...a },
      { id: 'b', tipo: 'lista' as const, ...direita },
      { id: 'c', tipo: 'lista' as const, x: 0.7, y: 0.1, w: 0.1, h: 0.1 },
    ]
    expect(widgetEm(ws, 0.2, 0.2, 'b')?.id).toBe('a')
    expect(widgetEm(ws, 0.2, 0.2, 'a')).toBeNull()
    expect(widgetEm(ws, 0.75, 0.15, 'a')?.id).toBe('c')
    expect(widgetEm(ws, 0.5, 0.9, 'a')).toBeNull()
  })

  it('sugere widgets que combinam, sem repetir o de origem nem os que não existem', () => {
    const todos = ['texto', 'tabela', 'lista', 'tarefasDiarias', 'calendario', 'topicos', 'eventos', 'timer'] as const
    expect(sugestoesPara('calendario', todos)).toEqual(['tarefasDiarias', 'eventos', 'timer', 'tabela', 'texto'])
    expect(sugestoesPara('texto', ['texto', 'lista'])).toEqual(['lista'])
    expect(sugestoesPara('codigo', todos).length).toBeGreaterThan(0)
  })
  it('a seta sai e chega nos lados pedidos', () => {
    const s = setaEntre(a, direita, 1000, 500, ['baixo', 'cima'])
    expect(s.inicio).toEqual(pontoDoLado(a, 'baixo', 1000, 500))
    expect(s.fim).toEqual(pontoDoLado(direita, 'cima', 1000, 500))
  })

  it('o lado de chegada é o mais perto de onde a seta foi solta', () => {
    expect(ladoMaisPerto(direita, { x: 610, y: 100 }, 1000, 500)).toBe('esquerda')
    expect(ladoMaisPerto(direita, { x: 800, y: -20 }, 1000, 500)).toBe('cima')
    expect(ladoMaisPerto(direita, { x: 990, y: 100 }, 1000, 500)).toBe('direita')
    expect(ladoOposto('direita')).toBe('esquerda')
    expect(ladoOposto('cima')).toBe('baixo')
  })
})
