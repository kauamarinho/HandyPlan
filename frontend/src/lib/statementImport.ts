import { type Lancamento, useFinancasStore } from '../stores/financasStore'
import { novoId } from '../stores/guiasStore'
import { BACKUP_MAX_TRANSACTIONS } from './financeBackup'
import { StatementError, type StatementRow } from './statementParser'

/** Extrato maior que isto não é lido (o mesmo teto do backup das finanças). */
export { BACKUP_MAX_BYTES as STATEMENT_MAX_BYTES } from './financeBackup'

/** Categoria dos lançamentos importados: o extrato não diz a categoria, e estas já existem no app. */
export const IMPORTED_CATEGORY = { receita: 'Outras receitas', despesa: 'Outras despesas' } as const

export interface ImportPlan {
  /** Lançamentos que ainda não existem, prontos para entrar */
  fresh: Omit<Lancamento, 'id'>[]
  /** Já existem nas finanças (mesma data, valor e descrição). Repetidas dentro do mesmo arquivo não contam como duplicata */
  duplicates: number
  invalid: number
}

/** Chave de repetição: mesma data, mesmo valor (com o sinal: receita ou despesa) e mesma descrição, sem diferenciar maiúsculas. */
const duplicateKey = (date: string, signedAmount: number, description: string) =>
  `${date}|${signedAmount.toFixed(2)}|${description.replace(/\s+/g, ' ').trim().toLowerCase()}`

const signed = (l: Pick<Lancamento, 'tipo' | 'valor'>) => (l.tipo === 'receita' ? l.valor : -l.valor)

const tooMany = (total: number) =>
  new StatementError(
    `Com este extrato as finanças passariam de ${total.toLocaleString('pt-BR')} lançamentos, mais que os ${BACKUP_MAX_TRANSACTIONS.toLocaleString('pt-BR')} que o backup consegue restaurar. Importe um período menor.`,
  )

/**
 * Separa o que é novo do que já está nos lançamentos. Negativo vira despesa e positivo, receita.
 * Lança StatementError quando o total passaria do teto do backup (o backup deixaria de ser restaurável).
 */
export function planImport(rows: StatementRow[], invalid: number, existing: Lancamento[]): ImportPlan {
  // Quantas vezes cada lançamento já existe. Duas compras iguais no mesmo extrato entram as duas;
  // reimportar o mesmo arquivo não duplica, porque só entra o que passa do que já existe.
  const known = new Map<string, number>()
  for (const l of existing) {
    const key = duplicateKey(l.data, signed(l), l.descricao)
    known.set(key, (known.get(key) ?? 0) + 1)
  }
  const fresh: ImportPlan['fresh'] = []
  let duplicates = 0
  for (const row of rows) {
    const key = duplicateKey(row.date, row.amount, row.description)
    const remaining = known.get(key) ?? 0
    if (remaining > 0) {
      known.set(key, remaining - 1)
      duplicates++
      continue
    }
    const tipo = row.amount < 0 ? 'despesa' : 'receita'
    fresh.push({ tipo, descricao: row.description, valor: Math.abs(row.amount), categoria: IMPORTED_CATEGORY[tipo], data: row.date })
  }
  if (existing.length + fresh.length > BACKUP_MAX_TRANSACTIONS) throw tooMany(existing.length + fresh.length)
  return { fresh, duplicates, invalid }
}

/** Soma os lançamentos novos aos que já existem, sem apagar nem sobrescrever. Devolve quantos entraram. */
export function applyImport(plan: ImportPlan): number {
  // Recalcula contra o estado atual (algo pode ter sido lançado depois da prévia), inclusive o teto
  const current = useFinancasStore.getState().lancamentos
  const again = planImport(
    plan.fresh.map((l) => ({ date: l.data, description: l.descricao, amount: signed(l) })),
    0,
    current,
  )
  // Uma gravação só, em vez de uma por lançamento (o extrato pode ter centenas)
  if (again.fresh.length) useFinancasStore.setState((s) => ({ lancamentos: [...s.lancamentos, ...again.fresh.map((l) => ({ id: novoId(), ...l }))] }))
  return again.fresh.length
}
