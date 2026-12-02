import { z } from 'zod'
import { useFinancasStore } from '../stores/financasStore'
import { useFixasStore } from '../stores/fixasStore'
import { paraISODia } from './datas'

/**
 * Backup das finanças em arquivo. Como elas ficam só neste aparelho, é por ele que se troca de aparelho ou se recupera
 * o que foi apagado. O arquivo é um JSON legível, sem cifra.
 */
export const BACKUP_MAX_BYTES = 5_000_000
/** Máximo de lançamentos que um backup restaura. A importação de extrato respeita o mesmo teto. */
export const BACKUP_MAX_TRANSACTIONS = 20_000

const id = z.string().min(1).max(80)
const description = z.string().max(200)
// Zero é aceito: um valor abaixo de um centavo digitado no componente é arredondado para zero
const amount = z.number().nonnegative()

const backupSchema = z.object({
  app: z.literal('handyplan'),
  kind: z.literal('finance-backup'),
  version: z.literal(1),
  exportedAt: z.string(),
  transactions: z
    .array(z.object({ id, tipo: z.enum(['receita', 'despesa']), descricao: description, valor: amount, categoria: z.string().max(60), data: z.iso.date() }))
    .max(BACKUP_MAX_TRANSACTIONS),
  fixedExpenses: z.array(z.object({ id, descricao: description, valor: amount, dia: z.number().int().min(1).max(31) })).max(1000),
})

export function buildBackup(now = new Date()): string {
  const backup: z.infer<typeof backupSchema> = {
    app: 'handyplan',
    kind: 'finance-backup',
    version: 1,
    exportedAt: now.toISOString(),
    transactions: useFinancasStore.getState().lancamentos,
    fixedExpenses: useFixasStore.getState().fixas,
  }
  return JSON.stringify(backup, null, 2)
}

export function downloadBackup(now = new Date()) {
  const url = URL.createObjectURL(new Blob([buildBackup(now)], { type: 'application/json' }))
  const link = document.createElement('a')
  link.href = url
  link.download = `handyplan-financas-${paraISODia(now)}.json`
  link.click()
  // Revogar na mesma hora cancelaria o download em alguns navegadores
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

/** Itens do arquivo que ainda não existem (nem se repetem dentro dele). */
function newItems<T extends { id: string }>(current: T[], incoming: T[]): T[] {
  const known = new Set(current.map((item) => item.id))
  return incoming.filter((item) => {
    if (known.has(item.id)) return false
    known.add(item.id)
    return true
  })
}

/** Soma ao que já existe os itens do arquivo, sem apagar nem sobrescrever. Lança Error com a mensagem para a tela. */
export function restoreBackup(text: string): { transactions: number; fixedExpenses: number } {
  let json: unknown
  try {
    json = JSON.parse(text)
  } catch {
    json = null
  }
  const parsed = backupSchema.safeParse(json)
  if (!parsed.success) throw new Error('Este arquivo não é um backup de finanças do HandyPlan.')

  const transactions = newItems(useFinancasStore.getState().lancamentos, parsed.data.transactions)
  const fixedExpenses = newItems(useFixasStore.getState().fixas, parsed.data.fixedExpenses)
  if (transactions.length) useFinancasStore.setState((s) => ({ lancamentos: [...s.lancamentos, ...transactions] }))
  if (fixedExpenses.length) useFixasStore.setState((s) => ({ fixas: [...s.fixas, ...fixedExpenses] }))
  return { transactions: transactions.length, fixedExpenses: fixedExpenses.length }
}

let askedToKeep = false

/** Pede ao navegador para não descartar os dados quando faltar espaço. Não impede a limpeza feita pela pessoa. */
export function requestPersistentStorage() {
  if (askedToKeep) return
  askedToKeep = true
  void navigator.storage?.persist?.().catch(() => undefined)
}
