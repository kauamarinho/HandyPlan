import { describe, expect, it } from 'vitest'
import { comecoDoDia, progressoDaEspera } from './timer'

describe('progressoDaEspera', () => {
  const MIN = 60000

  it('começa vazia, chega na metade e termina cheia', () => {
    expect(progressoDaEspera(0, 0, 120 * MIN)).toBe(0)
    expect(progressoDaEspera(60 * MIN, 0, 120 * MIN)).toBe(0.5)
    expect(progressoDaEspera(120 * MIN, 0, 120 * MIN)).toBe(1)
  })

  it('não sai do intervalo de 0 a 1', () => {
    expect(progressoDaEspera(-5 * MIN, 0, 60 * MIN)).toBe(0)
    expect(progressoDaEspera(90 * MIN, 0, 60 * MIN)).toBe(1)
  })

  it('espera sem duração conta como cheia', () => {
    expect(progressoDaEspera(10, 50, 50)).toBe(1)
  })
})

describe('comecoDoDia', () => {
  it('volta para a meia-noite do mesmo dia', () => {
    const t = new Date(2026, 5, 10, 14, 35, 12).getTime()
    expect(comecoDoDia(t)).toBe(new Date(2026, 5, 10, 0, 0, 0, 0).getTime())
  })
})
