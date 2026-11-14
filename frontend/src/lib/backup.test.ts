import { beforeEach, describe, expect, it } from 'vitest'
import { apagarDadosDoAparelho, criarCopia, lerCopia, restaurarCopia } from './backup'

const guardado = (state: object) => JSON.stringify({ state, version: 1 })
const copiaCom = (dados: Record<string, string>) => JSON.stringify({ app: 'handyplan', versao: 1, criadoEm: '', dados })

/** Um Storage que falha ao gravar certas chaves (como a cota do navegador estourando). */
class ArmazenamentoQueFalha implements Storage {
  private mapa = new Map<string, string>()
  constructor(private readonly falhaEm: (k: string) => boolean) {}
  get length() {
    return this.mapa.size
  }
  key(i: number) {
    return [...this.mapa.keys()][i] ?? null
  }
  getItem(k: string) {
    return this.mapa.get(k) ?? null
  }
  setItem(k: string, v: string) {
    if (this.falhaEm(k)) throw new Error('QuotaExceededError')
    this.mapa.set(k, v)
  }
  removeItem(k: string) {
    this.mapa.delete(k)
  }
  clear() {
    this.mapa.clear()
  }
}

describe('cópia dos dados', () => {
  beforeEach(() => localStorage.clear())

  it('guarda só os dados do usuário pedido, sem o sufixo', () => {
    localStorage.setItem('handyplan-textos:u1', guardado({ a: 1 }))
    localStorage.setItem('handyplan-guias:u1', guardado({ b: 2 }))
    localStorage.setItem('handyplan-textos:u2', guardado({ c: 3 }))
    localStorage.setItem('outro-app:u1', '{}')
    expect(Object.keys(criarCopia(1).dados).sort()).toEqual(['handyplan-guias', 'handyplan-textos'])
  })

  it('restaura trocando os dados atuais, no usuário de quem restaura', () => {
    localStorage.setItem('handyplan-textos:u7', guardado({ velho: true }))
    localStorage.setItem('handyplan-tabelas:u7', guardado({ some: true }))
    const copia = lerCopia(copiaCom({ 'handyplan-textos': guardado({ novo: true }) }))
    expect(restaurarCopia(7, copia)).toBe(1)
    expect(JSON.parse(localStorage.getItem('handyplan-textos:u7') as string).state).toEqual({ novo: true })
    expect(localStorage.getItem('handyplan-tabelas:u7')).toBeNull()
  })

  it('recusa arquivos que não são cópia, com nomes de fora ou valores quebrados', () => {
    expect(() => lerCopia('isto não é json')).toThrow('não é uma cópia')
    expect(() => lerCopia('{"app":"outro","versao":1,"dados":{}}')).toThrow('não é uma cópia')
    expect(() => lerCopia(copiaCom({ token: '{}' }))).toThrow('não reconhece')
    expect(() => lerCopia(copiaCom({ 'handyplan-textos:u9': '{}' }))).toThrow('não reconhece')
    expect(() => lerCopia(copiaCom({ 'handyplan-textos': '{quebrado' }))).toThrow('corrompida')
  })

  it('ignora stores que o app não conhece e exige o formato { state } nos que conhece', () => {
    const copia = lerCopia(copiaCom({ 'handyplan-textos': guardado({ a: 1 }), 'handyplan-qualquer-coisa': '{"x":1}', 'handyplan-notas': guardado({ velho: true }) }))
    expect(Object.keys(copia.dados)).toEqual(['handyplan-textos'])
    expect(() => lerCopia(copiaCom({ 'handyplan-textos': '{"a":1}' }))).toThrow('não reconhece')
    expect(() => lerCopia(copiaCom({ 'handyplan-textos': '[]' }))).toThrow('não reconhece')
  })

  it('se a cópia não couber, tudo volta ao que era e o erro avisa', () => {
    const storage = new ArmazenamentoQueFalha((k) => k === 'handyplan-tabelas:u1')
    storage.setItem('handyplan-textos:u1', guardado({ velho: true }))
    storage.setItem('handyplan-guias:u1', guardado({ velho: true }))
    const copia = lerCopia(copiaCom({ 'handyplan-textos': guardado({ novo: true }), 'handyplan-tabelas': guardado({ novo: true }) }))
    expect(() => restaurarCopia(1, copia, storage)).toThrow('não coube')
    // Os dados antigos continuam lá, e nada da cópia ficou pela metade
    expect(JSON.parse(storage.getItem('handyplan-textos:u1') as string).state).toEqual({ velho: true })
    expect(storage.getItem('handyplan-guias:u1')).not.toBeNull()
    expect(storage.getItem('handyplan-tabelas:u1')).toBeNull()
  })

  it('apaga só os dados do usuário', () => {
    localStorage.setItem('handyplan-textos:u1', '{}')
    localStorage.setItem('handyplan-textos:u2', '{}')
    expect(apagarDadosDoAparelho(1)).toBe(1)
    expect(localStorage.getItem('handyplan-textos:u1')).toBeNull()
    expect(localStorage.getItem('handyplan-textos:u2')).toBe('{}')
  })
})
