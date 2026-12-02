import { describe, expect, it } from 'vitest'
import { parseAmount, parseDate, parseStatement, StatementError, splitCsvLine } from './statementParser'

// Extrato de banco brasileiro: ";" separa, vírgula decimal, ponto de milhar, datas dd/mm/aaaa
const CSV_BR = [
  'Extrato da conta corrente',
  'Data;Descrição;Valor',
  '01/11/2026;Salário Empresa X;5.200,00',
  '03/11/2026;"Mercado; Bairro";-152,35',
  '05/11/2026;Aluguel;-1.500,00',
  '31/02/2026;Data impossível;-10,00',
  '06/11/2026;Valor estranho;abc',
  '',
].join('\r\n')

const CSV_COMMA = ['Date,Description,Amount', '2026-11-10,Coffee,-12.50', '2026-11-11,"Refund, store",30'].join('\n')

const OFX = `OFXHEADER:100
DATA:OFXSGML
<OFX><BANKMSGSRSV1><STMTTRNRS><STMTRS><BANKTRANLIST>
<STMTTRN>
<TRNTYPE>DEBIT
<DTPOSTED>20261115120000[-3:BRT]
<TRNAMT>-89.90
<FITID>1
<MEMO>Farmácia &amp; Cia
</STMTTRN>
<STMTTRN>
<TRNTYPE>CREDIT
<DTPOSTED>20261116
<TRNAMT>250,00
<NAME>PIX recebido
</STMTTRN>
<STMTTRN><TRNTYPE>DEBIT<DTPOSTED>20261117<TRNAMT>-40.00<MEMO>Uber</MEMO></STMTTRN>
<STMTTRN><DTPOSTED>xx<TRNAMT>-1.00<MEMO>Sem data</MEMO></STMTTRN>
</BANKTRANLIST></STMTRS></STMTTRNRS></BANKMSGSRSV1></OFX>`

describe('valores e datas no formato brasileiro', () => {
  it.each([
    ['1.234,56', 1234.56],
    ['-152,35', -152.35],
    ['R$ 10,00', 10],
    ['-R$ 10,00', -10],
    ['(25,00)', -25],
    ['50,00 D', -50],
    ['50,00 C', 50],
    ['12.5', 12.5],
    ['+7', 7],
    ['1,234.56', 1234.56],
    ['-1,234.56', -1234.56],
    ['1.234.567,89', 1234567.89],
    ['1,234,567.89', 1234567.89],
    ['1.234.567', 1234567],
    ['0,5', 0.5],
  ])('%s vira %d', (texto, valor) => {
    expect(parseAmount(texto)).toBe(valor)
  })

  it('o ano de 2 dígitos acima do ano que vem é do século passado', () => {
    const now = new Date('2026-12-02T12:00:00Z')
    expect(parseDate('15/11/26', now)).toBe('2026-11-15')
    expect(parseDate('15/11/99', now)).toBe('1999-11-15')
  })

  // "1.234" e "1,234" podem ser mil duzentos e trinta e quatro ou um e vinte e três: não adivinha
  it.each(['', 'abc', '1,2,3', 'R$', '--5', '1.234', '1,234', '1,234.5,6'])('recusa o valor "%s"', (texto) => {
    expect(parseAmount(texto)).toBeNull()
  })

  it.each([
    ['15/11/2026', '2026-11-15'],
    ['5/1/2026', '2026-01-05'],
    ['15/11/26', '2026-11-15'],
    ['15-11-2026', '2026-11-15'],
    ['2026-11-15', '2026-11-15'],
  ])('%s vira %s', (texto, iso) => {
    expect(parseDate(texto)).toBe(iso)
  })

  it.each(['31/02/2026', '11/15/2026', '2026-13-01', 'ontem', ''])('recusa a data "%s"', (texto) => {
    expect(parseDate(texto)).toBeNull()
  })

  it('separa a linha do CSV respeitando aspas', () => {
    expect(splitCsvLine('a;"b;c";"d ""e"""', ';')).toEqual(['a', 'b;c', 'd "e"'])
  })
})

describe('extrato CSV', () => {
  it('lê o extrato brasileiro e conta as linhas inválidas', () => {
    expect(parseStatement('extrato.csv', CSV_BR)).toEqual({
      rows: [
        { date: '2026-11-01', description: 'Salário Empresa X', amount: 5200 },
        { date: '2026-11-03', description: 'Mercado; Bairro', amount: -152.35 },
        { date: '2026-11-05', description: 'Aluguel', amount: -1500 },
      ],
      invalid: 2,
    })
  })

  it('lê o CSV separado por vírgula, com ponto decimal', () => {
    expect(parseStatement('bank.CSV', CSV_COMMA).rows).toEqual([
      { date: '2026-11-10', description: 'Coffee', amount: -12.5 },
      { date: '2026-11-11', description: 'Refund, store', amount: 30 },
    ])
  })
})

describe('extrato OFX', () => {
  it('lê as transações, com ou sem tag de fechamento', () => {
    expect(parseStatement('extrato.ofx', OFX)).toEqual({
      rows: [
        { date: '2026-11-15', description: 'Farmácia & Cia', amount: -89.9 },
        { date: '2026-11-16', description: 'PIX recebido', amount: 250 },
        { date: '2026-11-17', description: 'Uber', amount: -40 },
      ],
      invalid: 1,
    })
  })

  it('reconhece OFX salvo com extensão .txt', () => {
    expect(parseStatement('extrato.txt', OFX).rows).toHaveLength(3)
  })
})

describe('arquivo inválido', () => {
  it.each([
    ['PDF', 'extrato.pdf', '%PDF-1.4', 'Formato não aceito'],
    ['planilha do Excel', 'extrato.xlsx', 'PK', 'Formato não aceito'],
    ['arquivo vazio', 'extrato.csv', '  \n ', 'O arquivo está vazio'],
    ['CSV sem cabeçalho de data e valor', 'extrato.csv', 'nome;idade\nAna;30', 'Não encontrei as colunas de data e valor'],
    ['OFX sem transações', 'extrato.ofx', '<OFX></OFX>', 'Não encontrei lançamentos neste OFX'],
    ['CSV só com cabeçalho', 'extrato.csv', 'Data;Descrição;Valor', 'Não encontrei lançamentos neste CSV'],
  ])('%s: mensagem em português', (_caso, nome, texto, mensagem) => {
    expect(() => parseStatement(nome, texto)).toThrow(StatementError)
    expect(() => parseStatement(nome, texto)).toThrow(mensagem)
  })
})
