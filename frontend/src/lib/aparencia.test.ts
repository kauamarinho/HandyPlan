import { describe, expect, it } from 'vitest'
import { avancarMao, ehCorEscura, escalaComTom, PALETAS, useAparenciaStore } from './aparencia'

const estado = () => {
  const { navegacao, lateralOculta } = useAparenciaStore.getState()
  return navegacao === 'topo' ? 'topo' : lateralOculta ? 'sem barra' : 'lateral'
}

describe('mãozinha', () => {
  it('anda de lateral para sem barra e topo, e volta pelo mesmo caminho', () => {
    useAparenciaStore.setState({ navegacao: 'lateral', lateralOculta: false })
    const caminho = [estado()]
    for (let i = 0; i < 4; i++) {
      avancarMao()
      caminho.push(estado())
    }
    expect(caminho).toEqual(['lateral', 'sem barra', 'topo', 'sem barra', 'lateral'])
  })
})

describe('tonalidade da cor de destaque', () => {
  const escala = PALETAS.azul.escala

  it('tom 0 mantém a escala; negativo clareia e positivo escurece, sem passar das pontas', () => {
    expect(escalaComTom(escala, 0)).toEqual(escala)
    expect(escalaComTom(escala, -2)[600]).toBe(escala[400])
    expect(escalaComTom(escala, 3)[600]).toBe(escala[900])
    expect(escalaComTom(escala, 3)[900]).toBe(escala[900])
    expect(escalaComTom(escala, -6)[50]).toBe(escala[50])
    expect(escalaComTom(escala, -6)[600]).toBe(escala[50])
  })
})

describe('cor escura (letras brancas na barra lateral)', () => {
  it('separa fundos escuros dos claros', () => {
    expect(ehCorEscura('#0f172a')).toBe(true)
    expect(ehCorEscura('#db2777')).toBe(true)
    expect(ehCorEscura('#e0f2fe')).toBe(false)
    expect(ehCorEscura('#fde047')).toBe(false)
    expect(ehCorEscura('var(--x)')).toBe(false)
  })
})
