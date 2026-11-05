import { describe, expect, it } from 'vitest'
import { diasDaRecorrencia, formatarDuracao, mesmoDia, paraInputLocal, paraISODia, somarDias } from './datas'

describe('datas', () => {
  it('formata dia e data-hora no fuso local', () => {
    const d = new Date(2026, 10, 5, 18, 7)
    expect(paraISODia(d)).toBe('2026-11-05')
    expect(paraInputLocal(d)).toBe('2026-11-05T18:07')
  })

  it('soma dias atravessando o mês', () => {
    expect(paraISODia(somarDias(new Date(2026, 10, 29), 3))).toBe('2026-12-02')
    expect(mesmoDia(new Date(2026, 0, 1, 1), new Date(2026, 0, 1, 23))).toBe(true)
  })

  it('descreve durações e recorrências', () => {
    expect(formatarDuracao(90)).toMatch(/1\s*h/)
    expect(diasDaRecorrencia(null)).toEqual([])
  })
})
