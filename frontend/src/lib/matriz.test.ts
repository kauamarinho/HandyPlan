import { describe, expect, it } from 'vitest'
import { adicionarEixo, adicionarItem, itensDa, matrizPadrao, moverItem, removerEixo, renomearEixo } from './matriz'

describe('matriz', () => {
  it('nasce como a matriz de Eisenhower, vazia', () => {
    const m = matrizPadrao()
    expect(m.colunas.map((c) => c.nome)).toEqual(['Urgente', 'Não urgente'])
    expect(m.linhas.map((l) => l.nome)).toEqual(['Importante', 'Não importante'])
    expect(m.itens).toEqual([])
  })

  it('o item vai para a célula e se move para outra', () => {
    let m = adicionarItem(matrizPadrao(), 'importante', 'urgente', 'Entregar relatório')
    expect(itensDa(m, 'importante', 'urgente')).toHaveLength(1)
    m = moverItem(m, m.itens[0].id, 'naoImportante', 'naoUrgente')
    expect(itensDa(m, 'importante', 'urgente')).toHaveLength(0)
    expect(itensDa(m, 'naoImportante', 'naoUrgente').map((i) => i.texto)).toEqual(['Entregar relatório'])
    expect(adicionarItem(m, 'x', 'urgente')).toBe(m)
  })

  it('acrescenta linhas e colunas até 4 e renomeia', () => {
    let m = matrizPadrao()
    for (let i = 0; i < 5; i++) m = adicionarEixo(adicionarEixo(m, 'linha'), 'coluna')
    expect(m.linhas).toHaveLength(4)
    expect(m.colunas).toHaveLength(4)
    expect(renomearEixo(m, 'coluna', 'urgente', 'Hoje').colunas[0].nome).toBe('Hoje')
  })

  it('remover uma coluna leva os itens dela para a primeira que sobra; o mínimo é 2', () => {
    let m = adicionarEixo(matrizPadrao(), 'coluna')
    const nova = m.colunas[2].id
    m = adicionarItem(m, 'importante', nova, 'x')
    m = removerEixo(m, 'coluna', nova)
    expect(m.colunas).toHaveLength(2)
    expect(itensDa(m, 'importante', 'urgente').map((i) => i.texto)).toEqual(['x'])
    expect(removerEixo(m, 'coluna', 'urgente')).toBe(m)
  })
})
