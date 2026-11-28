import { beforeEach, describe, expect, it } from 'vitest'
import { apagarDadosDoAparelho } from './armazenamentoUsuario'

describe('apagar os dados do aparelho', () => {
  beforeEach(() => localStorage.clear())

  it('apaga só os dados do usuário', () => {
    localStorage.setItem('handyplan-textos:u1', '{}')
    localStorage.setItem('handyplan-textos:u2', '{}')
    expect(apagarDadosDoAparelho(1)).toBe(1)
    expect(localStorage.getItem('handyplan-textos:u1')).toBeNull()
    expect(localStorage.getItem('handyplan-textos:u2')).toBe('{}')
  })
})
