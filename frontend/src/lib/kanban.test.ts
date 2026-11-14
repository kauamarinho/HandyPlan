import { describe, expect, it } from 'vitest'
import { adicionarCartao, adicionarColuna, cartoesDa, moverCartao, MAX_COLUNAS, quadroPadrao, removerColuna, trocarCor } from './kanban'

describe('kanban', () => {
  it('nasce com A fazer, Em andamento e Completo, sem cartões', () => {
    const q = quadroPadrao()
    expect(q.colunas.map((c) => c.nome)).toEqual(['A fazer', 'Em andamento', 'Completo'])
    expect(q.cartoes).toEqual([])
  })

  it('cartão novo entra no fim da coluna', () => {
    let q = adicionarCartao(quadroPadrao(), 'fazer', 'a')
    q = adicionarCartao(q, 'fazer', 'b')
    expect(cartoesDa(q, 'fazer').map((c) => c.texto)).toEqual(['a', 'b'])
    expect(adicionarCartao(q, 'inexistente', 'x')).toBe(q)
  })

  it('mover leva o cartão para outra coluna, antes de um cartão ou para o fim', () => {
    let q = quadroPadrao()
    q = adicionarCartao(adicionarCartao(adicionarCartao(q, 'fazer', 'a'), 'fazer', 'b'), 'andamento', 'c')
    const [a, b, c] = q.cartoes
    const noFim = moverCartao(q, a.id, 'andamento')
    expect(cartoesDa(noFim, 'andamento').map((x) => x.texto)).toEqual(['c', 'a'])
    const antes = moverCartao(q, b.id, 'andamento', c.id)
    expect(cartoesDa(antes, 'andamento').map((x) => x.texto)).toEqual(['b', 'c'])
    expect(moverCartao(q, a.id, 'inexistente')).toBe(q)
  })

  it('remover coluna passa os cartões para a primeira que sobra, e a última não sai', () => {
    let q = adicionarCartao(quadroPadrao(), 'completo', 'feito')
    q = removerColuna(q, 'completo')
    expect(q.colunas.map((c) => c.id)).toEqual(['fazer', 'andamento'])
    expect(cartoesDa(q, 'fazer').map((c) => c.texto)).toEqual(['feito'])
    const uma = { ...q, colunas: [q.colunas[0]] }
    expect(removerColuna(uma, 'fazer')).toBe(uma)
  })

  it('colunas têm limite e a cor gira', () => {
    let q = quadroPadrao()
    for (let i = 0; i < 12; i++) q = adicionarColuna(q)
    expect(q.colunas).toHaveLength(MAX_COLUNAS)
    expect(trocarCor(quadroPadrao(), 'fazer').colunas[0].cor).toBe(1)
  })
})
