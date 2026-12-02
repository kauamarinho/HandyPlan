/**
 * Leitura de extratos bancários (CSV e OFX) feita só no navegador: recebe o texto do arquivo e devolve os lançamentos.
 * Nada aqui faz requisição; o arquivo nunca sai do aparelho.
 */

/** Um lançamento lido do extrato. O valor tem sinal: negativo é despesa, positivo é receita. */
export interface StatementRow {
  /** AAAA-MM-DD */
  date: string
  description: string
  amount: number
}

export interface ParsedStatement {
  rows: StatementRow[]
  /** Linhas com lançamento que não deu para entender (data, valor ou descrição inválidos) */
  invalid: number
}

/** Erro com a mensagem para mostrar na tela, em português. */
export class StatementError extends Error {}

export const MAX_DESCRIPTION = 80

/** "1.234,56", "-50,00", "R$ 10,00", "(25,00)" ou "12.5" em número. Devolve null quando não é um valor. */
export function parseAmount(raw: string): number | null {
  let text = raw.trim().replace(/\s/g, '').replace(/^R\$/i, '').replace(/^([+-])R\$/i, '$1')
  let negative = false
  if (/^\(.*\)$/.test(text)) {
    negative = true
    text = text.slice(1, -1)
  }
  // Sinal no fim, como em "50,00-" ou "50,00 D"
  if (/[-D]$/i.test(text) && !/^-/.test(text)) {
    negative = true
    text = text.replace(/[-D]$/i, '')
  } else if (/C$/i.test(text)) text = text.slice(0, -1)
  if (text.includes(',')) text = text.replace(/\./g, '').replace(',', '.')
  if (!/^[+-]?\d+(\.\d+)?$/.test(text)) return null
  const value = Number(text)
  if (!Number.isFinite(value)) return null
  return Math.round((negative ? -value : value) * 100) / 100
}

function isoDate(year: number, month: number, day: number): string | null {
  const d = new Date(Date.UTC(year, month - 1, day))
  if (d.getUTCFullYear() !== year || d.getUTCMonth() !== month - 1 || d.getUTCDate() !== day) return null
  return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`
}

/** "15/11/2026", "15/11/26", "15-11-2026" ou "2026-11-15" em AAAA-MM-DD. Devolve null quando não é uma data. */
export function parseDate(raw: string): string | null {
  const text = raw.trim()
  const br = /^(\d{1,2})[/.-](\d{1,2})[/.-](\d{2}|\d{4})$/.exec(text)
  if (br) {
    const year = br[3].length === 2 ? 2000 + Number(br[3]) : Number(br[3])
    return isoDate(year, Number(br[2]), Number(br[1]))
  }
  const iso = /^(\d{4})-(\d{2})-(\d{2})/.exec(text)
  return iso ? isoDate(Number(iso[1]), Number(iso[2]), Number(iso[3])) : null
}

const cleanDescription = (raw: string) => raw.replace(/\s+/g, ' ').trim().slice(0, MAX_DESCRIPTION)

function toRow(date: string, description: string, amount: string): StatementRow | null {
  const d = parseDate(date)
  const v = parseAmount(amount)
  const text = cleanDescription(description)
  if (!d || v === null || v === 0 || text === '') return null
  return { date: d, description: text, amount: v }
}

// ---------- CSV ----------

/** Separa uma linha de CSV respeitando aspas ("a;b" fica inteiro e "" vira uma aspa). */
export function splitCsvLine(line: string, separator: string): string[] {
  const cells: string[] = []
  let cell = ''
  let quoted = false
  for (let i = 0; i < line.length; i++) {
    const ch = line[i]
    if (quoted) {
      if (ch === '"' && line[i + 1] === '"') {
        cell += '"'
        i++
      } else if (ch === '"') quoted = false
      else cell += ch
    } else if (ch === '"') quoted = true
    else if (ch === separator) {
      cells.push(cell)
      cell = ''
    } else cell += ch
  }
  cells.push(cell)
  return cells.map((c) => c.trim())
}

const normalize = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .trim()

const DATE_HEADERS = ['data', 'date', 'data lancamento', 'data do lancamento', 'data movimento']
const DESCRIPTION_HEADERS = ['descricao', 'historico', 'description', 'lancamento', 'memo', 'detalhes', 'estabelecimento', 'titulo']
const AMOUNT_HEADERS = ['valor', 'amount', 'valor (r$)', 'valor r$', 'quantia']

const findColumn = (header: string[], names: string[]) => header.findIndex((h) => names.includes(h))

function parseCsv(text: string): ParsedStatement {
  const lines = text.split(/\r?\n/).filter((l) => l.trim() !== '')
  // Bancos brasileiros usam ";" (a vírgula é a dos centavos); os demais, "," ou tabulação. Antes do cabeçalho pode
  // haver linhas soltas (nome do banco, agência), então vale o separador com que o cabeçalho é encontrado.
  const isHeader = (line: string, sep: string) => {
    const cells = splitCsvLine(line, sep).map(normalize)
    return findColumn(cells, DATE_HEADERS) >= 0 && findColumn(cells, AMOUNT_HEADERS) >= 0
  }
  let separator = ';'
  let headerAt = -1
  for (const sep of [';', ',', '\t']) {
    headerAt = lines.findIndex((l) => isHeader(l, sep))
    if (headerAt >= 0) {
      separator = sep
      break
    }
  }
  if (headerAt < 0) throw new StatementError('Não encontrei as colunas de data e valor neste CSV. O extrato precisa ter um cabeçalho com "Data", "Descrição" e "Valor".')
  const header = splitCsvLine(lines[headerAt], separator).map(normalize)
  const date = findColumn(header, DATE_HEADERS)
  const amount = findColumn(header, AMOUNT_HEADERS)
  const description = findColumn(header, DESCRIPTION_HEADERS)
  const rows: StatementRow[] = []
  let invalid = 0
  for (const line of lines.slice(headerAt + 1)) {
    const cells = splitCsvLine(line, separator)
    const row = toRow(cells[date] ?? '', description >= 0 ? (cells[description] ?? '') : '', cells[amount] ?? '')
    if (row) rows.push(row)
    else invalid++
  }
  return { rows, invalid }
}

// ---------- OFX ----------

const decodeEntities = (s: string) =>
  s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&')

/** Valor de uma tag OFX (com ou sem fechamento, como no OFX 1.x em SGML). */
function ofxField(block: string, tag: string): string {
  const match = new RegExp(`<${tag}>([^<\\r\\n]*)`, 'i').exec(block)
  return match ? decodeEntities(match[1]).trim() : ''
}

function parseOfx(text: string): ParsedStatement {
  const blocks = text.split(/<STMTTRN>/i).slice(1)
  const rows: StatementRow[] = []
  let invalid = 0
  for (const raw of blocks) {
    const block = raw.split(/<\/STMTTRN>/i)[0]
    const posted = ofxField(block, 'DTPOSTED')
    const date = /^\d{8}/.test(posted) ? `${posted.slice(0, 4)}-${posted.slice(4, 6)}-${posted.slice(6, 8)}` : ''
    const description = ofxField(block, 'MEMO') || ofxField(block, 'NAME')
    const row = toRow(date, description, ofxField(block, 'TRNAMT'))
    if (row) rows.push(row)
    else invalid++
  }
  return { rows, invalid }
}

// ---------- Entrada ----------

export type StatementFormat = 'csv' | 'ofx'

/** Descobre o formato pelo nome e, na dúvida, pelo conteúdo. PDF e outros formatos não são aceitos. */
export function detectFormat(fileName: string, text: string): StatementFormat {
  const ext = fileName.toLowerCase().split('.').pop() ?? ''
  if (ext === 'ofx' || ext === 'qfx') return 'ofx'
  if (ext === 'csv' || ext === 'txt') return /<OFX>|OFXHEADER/i.test(text) ? 'ofx' : 'csv'
  throw new StatementError('Formato não aceito. Escolha um extrato em CSV ou OFX (PDF não é aceito).')
}

/** Lê o texto do extrato. Lança StatementError com a mensagem para a tela quando o arquivo não serve. */
export function parseStatement(fileName: string, text: string): ParsedStatement {
  const format = detectFormat(fileName, text)
  if (text.trim() === '') throw new StatementError('O arquivo está vazio.')
  const result = format === 'ofx' ? parseOfx(text) : parseCsv(text)
  if (result.rows.length === 0 && result.invalid === 0) {
    throw new StatementError(format === 'ofx' ? 'Não encontrei lançamentos neste OFX.' : 'Não encontrei lançamentos neste CSV.')
  }
  return result
}
