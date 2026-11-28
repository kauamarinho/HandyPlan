import { describe, expect, it } from 'vitest'
import { aplicarAparencia, avancarMao, corDoFundo, ehCorEscura, PALETAS, useAparenciaStore, VISUAL_PADRAO } from './aparencia'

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

describe('tonalidade salva por versões antigas', () => {
  it('é descartada: a cor escolhida volta ao tom padrão', async () => {
    localStorage.setItem('handyplan-aparencia', JSON.stringify({ state: { paleta: 'rosa', tom: -4 }, version: 1 }))
    await useAparenciaStore.persist.rehydrate()
    const salvo = useAparenciaStore.getState()
    expect(salvo.paleta).toBe('rosa')
    expect(salvo).not.toHaveProperty('tom')

    aplicarAparencia({ paleta: salvo.paleta, superficie: 'branco', botaoPaleta: 'destaque', botaoEstilo: 'solido' })
    for (const [t, hex] of Object.entries(PALETAS.rosa.escala)) {
      expect(document.documentElement.style.getPropertyValue(`--paleta-${t}`)).toBe(hex)
    }
    expect(corDoFundo(VISUAL_PADRAO, salvo.paleta)).toBe(PALETAS.rosa.escala[600])
    // A próxima gravação já sai sem o campo antigo
    salvo.definirPaleta('rosa')
    expect(JSON.parse(localStorage.getItem('handyplan-aparencia') ?? '{}').state).not.toHaveProperty('tom')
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
