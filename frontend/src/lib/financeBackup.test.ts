import { beforeEach, describe, expect, it } from 'vitest'
import { useFinancasStore, type Lancamento } from '../stores/financasStore'
import { useFixasStore } from '../stores/fixasStore'
import { buildBackup, restoreBackup } from './financeBackup'

const entry: Lancamento = { id: 'a', tipo: 'despesa', descricao: 'Mercado', valor: 52.3, categoria: 'Alimentação', data: '2026-11-01' }
const fixed = { id: 'f', descricao: 'Aluguel', valor: 1500, dia: 10 }

const file = (changes: object) =>
  JSON.stringify({ app: 'handyplan', kind: 'finance-backup', version: 1, exportedAt: '2026-11-28T00:00:00.000Z', transactions: [], fixedExpenses: [], ...changes })

beforeEach(() => {
  useFinancasStore.setState({ lancamentos: [] })
  useFixasStore.setState({ fixas: [] })
})

describe('backup das finanças', () => {
  it('o que foi baixado volta igual', () => {
    useFinancasStore.setState({ lancamentos: [entry] })
    useFixasStore.setState({ fixas: [fixed] })
    const backup = buildBackup()
    useFinancasStore.setState({ lancamentos: [] })
    useFixasStore.setState({ fixas: [] })

    expect(restoreBackup(backup)).toEqual({ transactions: 1, fixedExpenses: 1 })
    expect(useFinancasStore.getState().lancamentos).toEqual([entry])
    expect(useFixasStore.getState().fixas).toEqual([fixed])
  })

  it('soma sem duplicar nem sobrescrever o que já existe', () => {
    useFinancasStore.setState({ lancamentos: [entry] })
    const other = { ...entry, id: 'b' }

    const added = restoreBackup(file({ transactions: [{ ...entry, valor: 999 }, other, other] }))

    expect(added).toEqual({ transactions: 1, fixedExpenses: 0 })
    expect(useFinancasStore.getState().lancamentos).toEqual([entry, other])
  })

  it('descarta campos que não são do app', () => {
    restoreBackup(file({ transactions: [{ ...entry, extra: 'x' }] }))
    expect(useFinancasStore.getState().lancamentos).toEqual([entry])
  })

  it.each([
    ['texto que não é JSON', 'data;valor'],
    ['outro JSON', '{"a":1}'],
    ['valor negativo', file({ transactions: [{ ...entry, valor: -1 }] })],
    ['data impossível', file({ transactions: [{ ...entry, data: '2026-02-31' }] })],
    ['dia de vencimento fora do mês', file({ fixedExpenses: [{ ...fixed, dia: 40 }] })],
    ['um item inválido no meio de válidos', file({ transactions: [entry, { ...entry, id: 'b', tipo: 'outro' }] })],
  ])('recusa %s sem mudar nada', (_caso, text) => {
    expect(() => restoreBackup(text)).toThrow('não é um backup')
    expect(useFinancasStore.getState().lancamentos).toEqual([])
    expect(useFixasStore.getState().fixas).toEqual([])
  })
})
