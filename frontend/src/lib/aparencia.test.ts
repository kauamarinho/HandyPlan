import { describe, expect, it } from 'vitest'
import { aplicarAparencia, avancarMao, CONJUNTOS_CORES, coresDoConjunto, corDoFundo, ehCorEscura, PALETAS, SUPERFICIES, TONS_DESTAQUE_DISTINTOS, tonsDoDestaque, useAparenciaStore, VISUAL_PADRAO } from './aparencia'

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

const rgb = (hex: string) => [1, 3, 5].map((i) => Number.parseInt(hex.slice(i, i + 2), 16))
const luminancia = (hex: string) => {
  const [r, g, b] = rgb(hex).map((v) => {
    const c = v / 255
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
const contraste = (a: string, b: string) => {
  const [claro, escuro] = [luminancia(a), luminancia(b)].sort((x, y) => y - x)
  return (claro + 0.05) / (escuro + 0.05)
}
const distancia = (a: string, b: string) => Math.hypot(...rgb(a).map((v, i) => v - rgb(b)[i]))

describe('cores dos widgets', () => {
  it.each(Object.keys(PALETAS) as (keyof typeof PALETAS)[])('"Tons do destaque" de %s tem sete cores distintas', (paleta) => {
    const tons = tonsDoDestaque(paleta)
    expect(tons).toHaveLength(TONS_DESTAQUE_DISTINTOS)
    expect(new Set(tons).size).toBe(tons.length)
    for (let i = 0; i < tons.length; i++) for (let j = i + 1; j < tons.length; j++) expect(distancia(tons[i], tons[j])).toBeGreaterThanOrEqual(24)
  })

  it('nenhum conjunto predefinido repete cor', () => {
    for (const [id, conjunto] of Object.entries(CONJUNTOS_CORES)) {
      if (id === 'destaque') continue
      expect(new Set(conjunto.cores).size, id).toBe(conjunto.cores.length)
    }
  })

  it('o conjunto do destaque cobre todas as posições, repetindo só depois dos sete tons', () => {
    const cores = coresDoConjunto('destaque', 'azul')
    expect(cores).toHaveLength(CONJUNTOS_CORES.vibrante.cores.length)
    expect(new Set(cores).size).toBe(TONS_DESTAQUE_DISTINTOS)
  })
})

describe('ícones da aba ativa', () => {
  // Favoritar, fixar e excluir usam o tom slate-500 sobre a pastilha da aba ativa (a cor dos cartões da superfície)
  it.each(Object.entries(SUPERFICIES).filter(([, s]) => s.modo === 'claro' && !s.card.startsWith('var(')))(
    'no tema claro "%s" o ícone tem contraste AA',
    (_id, superficie) => {
      expect(contraste('#64748b', superficie.card)).toBeGreaterThanOrEqual(4.5)
    },
  )

  it('no tema escuro o ícone tem contraste AA sobre a pastilha', () => {
    expect(contraste('#8e8e8e', '#161616')).toBeGreaterThanOrEqual(4.5)
  })
})
