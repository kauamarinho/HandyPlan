import { beforeEach, describe, expect, it } from 'vitest'
import { apagarDadosDoAparelho, criarCopia, lerCopia, restaurarCopia } from './backup'

describe('cópia dos dados', () => {
  beforeEach(() => localStorage.clear())

  it('guarda só os dados do usuário pedido, sem o sufixo', () => {
    localStorage.setItem('handyplan-notas:u1', '{"a":1}')
    localStorage.setItem('handyplan-guias:u1', '{"b":2}')
    localStorage.setItem('handyplan-notas:u2', '{"c":3}')
    localStorage.setItem('outro-app:u1', '{}')
    expect(criarCopia(1).dados).toEqual({ 'handyplan-notas': '{"a":1}', 'handyplan-guias': '{"b":2}' })
  })

  it('restaura trocando os dados atuais, no usuário de quem restaura', () => {
    localStorage.setItem('handyplan-notas:u7', '{"velho":true}')
    localStorage.setItem('handyplan-extra:u7', '{"some":true}')
    const copia = lerCopia(JSON.stringify({ app: 'handyplan', versao: 1, criadoEm: '', dados: { 'handyplan-notas': '{"novo":true}' } }))
    expect(restaurarCopia(7, copia)).toBe(1)
    expect(localStorage.getItem('handyplan-notas:u7')).toBe('{"novo":true}')
    expect(localStorage.getItem('handyplan-extra:u7')).toBeNull()
  })

  it('recusa arquivos que não são cópia, com chaves de fora ou valores quebrados', () => {
    expect(() => lerCopia('isto não é json')).toThrow('não é uma cópia')
    expect(() => lerCopia('{"app":"outro","versao":1,"dados":{}}')).toThrow('não é uma cópia')
    expect(() => lerCopia('{"app":"handyplan","versao":1,"dados":{"token":"{}"}}')).toThrow('não reconhece')
    expect(() => lerCopia('{"app":"handyplan","versao":1,"dados":{"handyplan-x:u9":"{}"}}')).toThrow('não reconhece')
    expect(() => lerCopia('{"app":"handyplan","versao":1,"dados":{"handyplan-x":"{quebrado"}}')).toThrow('corrompida')
  })

  it('apaga só os dados do usuário', () => {
    localStorage.setItem('handyplan-notas:u1', '{}')
    localStorage.setItem('handyplan-notas:u2', '{}')
    expect(apagarDadosDoAparelho(1)).toBe(1)
    expect(localStorage.getItem('handyplan-notas:u1')).toBeNull()
    expect(localStorage.getItem('handyplan-notas:u2')).toBe('{}')
  })
})
