import { describe, expect, it } from 'vitest'
import { adicionarColuna, adicionarLinha, definirCelula, mudarTipoColuna, removerColuna, tabelaPadrao } from './tabela'

describe('tabela', () => {
  it('nasce com Nome, Status e Data e três linhas vazias', () => {
    const t = tabelaPadrao()
    expect(t.colunas.map((c) => c.nome)).toEqual(['Nome', 'Status', 'Data'])
    expect(t.linhas).toHaveLength(3)
  })

  it('edita células e acrescenta linhas', () => {
    let t = tabelaPadrao()
    t = definirCelula(t, t.linhas[0].id, 'nome', 'Revisar projeto')
    t = adicionarLinha(t, { nome: 'Outra' })
    expect(t.linhas[0].celulas.nome).toBe('Revisar projeto')
    expect(t.linhas).toHaveLength(4)
  })

  it('remover uma coluna apaga os valores dela e a última coluna não sai', () => {
    let t = tabelaPadrao()
    t = { ...t, linhas: t.linhas.map((l) => ({ ...l, celulas: { nome: 'a', data: '2026-01-01' } })) }
    t = removerColuna(t, 'data')
    expect(t.colunas.map((c) => c.id)).toEqual(['nome', 'status'])
    expect(t.linhas[0].celulas).toEqual({ nome: 'a' })
    const uma = { ...t, colunas: [t.colunas[0]] }
    expect(removerColuna(uma, 'nome').colunas).toHaveLength(1)
  })

  it('mudar o tipo converte o que faz sentido e esvazia o resto', () => {
    let t = tabelaPadrao()
    t = { ...t, linhas: [{ id: 'a', celulas: { nome: '42', data: '2026-01-15', status: 'andamento' } }, { id: 'b', celulas: { nome: 'Maria', data: 'x' } }] }
    // texto -> número: fica só o que é número
    let n = mudarTipoColuna(t, 'nome', 'numero')
    expect(n.linhas.map((l) => l.celulas.nome)).toEqual(['42', ''])
    // data -> texto: as datas ficam como texto
    n = mudarTipoColuna(t, 'data', 'texto')
    expect(n.linhas.map((l) => l.celulas.data)).toEqual(['2026-01-15', 'x'])
    // status -> texto: vira o nome da opção
    n = mudarTipoColuna(t, 'status', 'texto')
    expect(n.linhas[0].celulas.status).toBe('Em andamento')
    // texto -> data: só o que já é uma data
    n = mudarTipoColuna({ ...t, linhas: [{ id: 'c', celulas: { nome: '2026-02-01' } }, { id: 'd', celulas: { nome: 'ontem' } }] }, 'nome', 'data')
    expect(n.linhas.map((l) => l.celulas.nome)).toEqual(['2026-02-01', ''])
  })

  it('mudar o tipo para status cria as opções e esvazia', () => {
    let t = tabelaPadrao()
    t = { ...t, linhas: t.linhas.map((l) => ({ ...l, celulas: { nome: 'texto', data: '2026-01-01' } })) }
    t = mudarTipoColuna(t, 'data', 'status')
    expect(t.colunas.find((c) => c.id === 'data')?.opcoes).toHaveLength(3)
    expect(t.linhas[0].celulas.data).toBe('')
    expect(adicionarColuna(t, 'status').colunas.at(-1)?.opcoes).toHaveLength(3)
  })
})
