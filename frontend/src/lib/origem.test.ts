import { describe, expect, it } from 'vitest'
import { MARGEM_LIVRE, origemDoQuadro } from './origem'

describe('origem do quadro', () => {
  it('sem modo livre e sem posições negativas, a origem é zero', () => {
    expect(origemDoQuadro([{ x: 0, y: 0 }, { x: 1, y: 2 }], false)).toEqual({ x: 0, y: 0 })
  })

  it('posições negativas puxam a origem, para nada ficar fora da área', () => {
    expect(origemDoQuadro([{ x: -1.5, y: 0.2 }, { x: 0, y: -0.5 }], false)).toEqual({ x: 1.5, y: 0.5 })
  })

  it('no modo livre há sempre a folga para esquerda e para cima', () => {
    expect(origemDoQuadro([{ x: 0, y: 0 }], true)).toEqual({ x: MARGEM_LIVRE, y: MARGEM_LIVRE })
    expect(origemDoQuadro([], true)).toEqual({ x: MARGEM_LIVRE, y: MARGEM_LIVRE })
    // Um widget na borda esquerda (x = -5) leva a origem a 7: sobram 2 telas além dele
    expect(origemDoQuadro([{ x: -5, y: 0 }], true)).toEqual({ x: 7, y: MARGEM_LIVRE })
  })
})
