import { beforeEach, describe, expect, it } from 'vitest'
import { type Lancamento, useFinancasStore } from '../stores/financasStore'
import { applyImport, planImport } from './statementImport'
import type { StatementRow } from './statementParser'

const existing: Lancamento = { id: 'a', tipo: 'despesa', descricao: 'Mercado', valor: 52.3, categoria: 'Alimentação', data: '2026-11-01' }
const row = (amount: number, description = 'Mercado', date = '2026-11-01'): StatementRow => ({ date, description, amount })

beforeEach(() => {
  useFinancasStore.setState({ lancamentos: [] })
})

describe('plano da importação', () => {
  it('negativo vira despesa e positivo vira receita, sempre com valor positivo', () => {
    const plan = planImport([row(-10, 'Padaria'), row(300, 'Salário')], 0, [])
    expect(plan.fresh).toEqual([
      { tipo: 'despesa', descricao: 'Padaria', valor: 10, categoria: 'Outras despesas', data: '2026-11-01' },
      { tipo: 'receita', descricao: 'Salário', valor: 300, categoria: 'Outras receitas', data: '2026-11-01' },
    ])
  })

  // Teste-guarda: a mesma data, valor e descrição não entram duas vezes, de onde quer que venha a repetição
  it.each([
    ['igual a um lançamento que já existe', [row(-52.3)], [existing], 0],
    ['já existe, com maiúsculas e espaços diferentes', [row(-52.3, '  MERCADO ')], [existing], 0],
    ['repetido dentro do próprio arquivo (só o primeiro entra)', [row(-52.3), row(-52.3, 'mercado')], [], 1],
  ])('ignora a repetição: %s', (_caso, rows, current, entram) => {
    const plan = planImport(rows, 0, current)
    expect(plan.fresh).toHaveLength(entram)
    expect(plan.duplicates).toBe(rows.length - entram)
  })

  it.each([
    ['outra data', row(-52.3, 'Mercado', '2026-11-02')],
    ['outro valor', row(-52.31)],
    ['outra descrição', row(-52.3, 'Mercado 2')],
    ['mesmo valor, mas receita', row(52.3)],
  ])('não confunde com repetição: %s', (_caso, r) => {
    const plan = planImport([r], 0, [existing])
    expect(plan.fresh).toHaveLength(1)
    expect(plan.duplicates).toBe(0)
  })

  it('leva adiante a contagem de inválidos', () => {
    expect(planImport([], 3, []).invalid).toBe(3)
  })
})

describe('confirmar a importação', () => {
  it('soma aos lançamentos sem apagar o que existe', () => {
    useFinancasStore.setState({ lancamentos: [existing] })
    const added = applyImport(planImport([row(-10, 'Padaria'), row(-52.3)], 0, [existing]))
    const lancamentos = useFinancasStore.getState().lancamentos
    expect(added).toBe(1)
    expect(lancamentos).toHaveLength(2)
    expect(lancamentos[0]).toEqual(existing)
    expect(lancamentos[1]).toMatchObject({ tipo: 'despesa', descricao: 'Padaria', valor: 10 })
    expect(lancamentos[1].id).toBeTruthy()
  })

  it('importar o mesmo extrato de novo não duplica nada', () => {
    const rows = [row(-10, 'Padaria'), row(300, 'Salário')]
    applyImport(planImport(rows, 0, useFinancasStore.getState().lancamentos))
    const plan = planImport(rows, 0, useFinancasStore.getState().lancamentos)
    expect(plan.duplicates).toBe(2)
    expect(applyImport(plan)).toBe(0)
    expect(useFinancasStore.getState().lancamentos).toHaveLength(2)
  })

  it('confere de novo na hora de gravar: o que foi lançado depois da prévia não duplica', () => {
    const plan = planImport([row(-10, 'Padaria')], 0, [])
    useFinancasStore.getState().adicionar({ tipo: 'despesa', descricao: 'Padaria', valor: 10, categoria: 'Alimentação', data: '2026-11-01' })
    expect(applyImport(plan)).toBe(0)
    expect(useFinancasStore.getState().lancamentos).toHaveLength(1)
  })
})
