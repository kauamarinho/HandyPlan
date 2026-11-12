import { describe, expect, it } from 'vitest'
import { avancarMao, useAparenciaStore } from './aparencia'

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
