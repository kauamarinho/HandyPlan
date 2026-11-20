import { describe, expect, it } from 'vitest'
import {
  adicionarEixo,
  adicionarItem,
  adicionarItemChecklist,
  alternarConcluido,
  alternarEtiqueta,
  alternarItemChecklist,
  CORES_ETIQUETA,
  definirDescricao,
  definirPrazo,
  editarItemChecklist,
  itensDa,
  matrizPadrao,
  MAX_CHECKLIST,
  MAX_DESCRICAO,
  MAX_ETIQUETAS,
  moverItem,
  nomearEtiqueta,
  normalizarMatriz,
  progressoChecklist,
  removerEixo,
  removerItemChecklist,
  renomearEixo,
  situacaoDoPrazo,
} from './matriz'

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

  describe('recursos de cartão', () => {
    const comItem = () => {
      const m = adicionarItem(matrizPadrao(), 'importante', 'urgente', 'x')
      return { m, id: m.itens[0].id }
    }

    it('o item nasce com os valores padrão', () => {
      const { m } = comItem()
      expect(m.itens[0]).toMatchObject({ etiquetas: [], prazo: null, concluido: false, checklist: [], descricao: '' })
    })

    it('alterna etiquetas, nomeia e respeita o limite de 6', () => {
      let { m, id } = comItem()
      m = alternarEtiqueta(m, id, 'verde')
      m = nomearEtiqueta(m, id, 'verde', 'Casa'.repeat(10))
      expect(m.itens[0].etiquetas).toEqual([{ cor: 'verde', nome: 'CasaCasaCasaCasaCasa' }])
      m = alternarEtiqueta(m, id, 'verde')
      expect(m.itens[0].etiquetas).toEqual([])
      for (const cor of CORES_ETIQUETA) m = alternarEtiqueta(m, id, cor)
      expect(m.itens[0].etiquetas).toHaveLength(MAX_ETIQUETAS)
    })

    it('aceita só data válida no prazo', () => {
      let { m, id } = comItem()
      m = definirPrazo(m, id, '2026-11-20')
      expect(m.itens[0].prazo).toBe('2026-11-20')
      expect(definirPrazo(m, id, '2026-02-31').itens[0].prazo).toBeNull()
      expect(definirPrazo(m, id, 'amanhã').itens[0].prazo).toBeNull()
      expect(definirPrazo(m, id, null).itens[0].prazo).toBeNull()
    })

    it('classifica o prazo: vencido, em breve (até 1 dia) e ok', () => {
      const hoje = new Date(2026, 10, 20, 15, 0)
      expect(situacaoDoPrazo('2026-11-19', hoje)).toBe('vencido')
      expect(situacaoDoPrazo('2026-11-20', hoje)).toBe('breve')
      expect(situacaoDoPrazo('2026-11-21', hoje)).toBe('breve')
      expect(situacaoDoPrazo('2026-11-22', hoje)).toBe('ok')
    })

    it('conclui, descreve com limite e mexe no checklist', () => {
      let { m, id } = comItem()
      m = alternarConcluido(m, id)
      expect(m.itens[0].concluido).toBe(true)
      expect(definirDescricao(m, id, 'a'.repeat(MAX_DESCRICAO + 5)).itens[0].descricao).toHaveLength(MAX_DESCRICAO)

      m = adicionarItemChecklist(m, id, '  comprar  ')
      m = adicionarItemChecklist(m, id, '   ')
      m = adicionarItemChecklist(m, id, 'ligar')
      expect(m.itens[0].checklist.map((p) => p.texto)).toEqual(['comprar', 'ligar'])
      const [a, b] = m.itens[0].checklist
      m = alternarItemChecklist(m, id, a.id)
      m = editarItemChecklist(m, id, b.id, 'ligar já')
      expect(progressoChecklist(m.itens[0])).toEqual({ feitos: 1, total: 2 })
      expect(m.itens[0].checklist[1].texto).toBe('ligar já')
      m = removerItemChecklist(m, id, a.id)
      expect(progressoChecklist(m.itens[0])).toEqual({ feitos: 0, total: 1 })
    })

    it('o checklist para em 20 passos', () => {
      let { m, id } = comItem()
      for (let i = 0; i < MAX_CHECKLIST + 3; i++) m = adicionarItemChecklist(m, id, `p${i}`)
      expect(m.itens[0].checklist).toHaveLength(MAX_CHECKLIST)
    })

    it('mover e remover eixo preservam os recursos do item', () => {
      let { m, id } = comItem()
      m = alternarEtiqueta(m, id, 'azul')
      m = moverItem(m, id, 'naoImportante', 'naoUrgente')
      expect(m.itens[0].etiquetas).toHaveLength(1)
    })
  })

  describe('matriz gravada no formato antigo', () => {
    const antiga = {
      colunas: [{ id: 'urgente', nome: 'Urgente' }, { id: 'naoUrgente', nome: 'Não urgente' }],
      linhas: [{ id: 'importante', nome: 'Importante' }, { id: 'naoImportante', nome: 'Não importante' }],
      itens: [{ id: 'a', texto: 'Antigo', linha: 'importante', coluna: 'urgente' }, { texto: 'sem id' }, null],
    }

    it('ganha valores padrão e descarta item inválido', () => {
      const m = normalizarMatriz(antiga)
      expect(m?.itens).toEqual([{ id: 'a', texto: 'Antigo', linha: 'importante', coluna: 'urgente', etiquetas: [], prazo: null, concluido: false, checklist: [], descricao: '' }])
    })

    it('saneia campos novos malformados', () => {
      const m = normalizarMatriz({
        ...antiga,
        itens: [{ id: 'a', texto: 'x', linha: 'importante', coluna: 'urgente', etiquetas: [{ cor: 'roxo', nome: 'n' }, { cor: 'roxo' }, { cor: 'bege' }], prazo: '2026-13-01', concluido: 'sim', checklist: [{ id: 'p', texto: 't', feito: true }, { texto: 'sem id' }] }],
      })
      expect(m?.itens[0]).toMatchObject({ etiquetas: [{ cor: 'roxo', nome: 'n' }], prazo: null, concluido: false, checklist: [{ id: 'p', texto: 't', feito: true }] })
    })

    it('rejeita o que não é matriz', () => {
      expect(normalizarMatriz(null)).toBeNull()
      expect(normalizarMatriz({ itens: [] })).toBeNull()
    })
  })
})
