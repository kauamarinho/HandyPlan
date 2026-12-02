import { type Lancamento, useFinancasStore } from '../stores/financasStore'
import { novoId } from '../stores/guiasStore'
import type { StatementRow } from './statementParser'

/** Extrato maior que isto não é lido (o mesmo teto do backup das finanças). */
export { BACKUP_MAX_BYTES as STATEMENT_MAX_BYTES } from './financeBackup'

/** Categoria dos lançamentos importados: o extrato não diz a categoria, e estas já existem no app. */
export const IMPORTED_CATEGORY = { receita: 'Outras receitas', despesa: 'Outras despesas' } as const

export interface ImportPlan {
  /** Lançamentos que ainda não existem, prontos para entrar */
  fresh: Omit<Lancamento, 'id'>[]
  /** Iguais a um lançamento que já existe ou a outro do mesmo arquivo (mesma data, valor e descrição) */
  duplicates: number
  invalid: number
}

/** Chave de repetição: mesma data, mesmo valor (com o sinal: receita ou despesa) e mesma descrição, sem diferenciar maiúsculas. */
const duplicateKey = (date: string, signedAmount: number, description: string) =>
  `${date}|${signedAmount.toFixed(2)}|${description.replace(/\s+/g, ' ').trim().toLowerCase()}`

const signed = (l: Pick<Lancamento, 'tipo' | 'valor'>) => (l.tipo === 'receita' ? l.valor : -l.valor)

/** Separa o que é novo do que já está nos lançamentos. Negativo vira despesa e positivo, receita. */
export function planImport(rows: StatementRow[], invalid: number, existing: Lancamento[]): ImportPlan {
  const known = new Set(existing.map((l) => duplicateKey(l.data, signed(l), l.descricao)))
  const fresh: ImportPlan['fresh'] = []
  let duplicates = 0
  for (const row of rows) {
    const key = duplicateKey(row.date, row.amount, row.description)
    if (known.has(key)) {
      duplicates++
      continue
    }
    known.add(key)
    const tipo = row.amount < 0 ? 'despesa' : 'receita'
    fresh.push({ tipo, descricao: row.description, valor: Math.abs(row.amount), categoria: IMPORTED_CATEGORY[tipo], data: row.date })
  }
  return { fresh, duplicates, invalid }
}

/** Soma os lançamentos novos aos que já existem, sem apagar nem sobrescrever. Devolve quantos entraram. */
export function applyImport(plan: ImportPlan): number {
  // Recalcula contra o estado atual: entre a prévia e a confirmação algo pode ter sido lançado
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
