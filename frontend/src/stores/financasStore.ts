import { useMemo } from 'react'
import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { novoId } from './guiasStore'
import { armazenamentoDoUsuario, registrarStoreDoUsuario } from '../lib/armazenamentoUsuario'

export type TipoLancamento = 'receita' | 'despesa'

export const CATEGORIAS_FINANCAS: Record<TipoLancamento, string[]> = {
  receita: ['Salário', 'Renda extra', 'Investimentos', 'Outras receitas'],
  despesa: ['Moradia', 'Alimentação', 'Transporte', 'Saúde', 'Educação', 'Lazer', 'Assinaturas', 'Outras despesas'],
}

export interface Lancamento {
  id: string
  tipo: TipoLancamento
  descricao: string
  /** Em reais, sempre positivo */
  valor: number
  categoria: string
  /** AAAA-MM-DD */
  data: string
}

interface Estado {
  lancamentos: Lancamento[]
  adicionar: (l: Omit<Lancamento, 'id'>) => void
  excluir: (id: string) => void
}

/** Lançamentos de finanças pessoais: ficam só neste navegador, com os dados locais do usuário, e não vão para o servidor. */
export const useFinancasStore = create<Estado>()(
  persist(
    (set) => ({
      lancamentos: [],
      adicionar: (l) => set((s) => ({ lancamentos: [...s.lancamentos, { id: novoId(), ...l }] })),
      excluir: (id) => set((s) => ({ lancamentos: s.lancamentos.filter((l) => l.id !== id) })),
    }),
    { name: 'handyplan-financas', version: 1, storage: armazenamentoDoUsuario, skipHydration: true },
  ),
)

registrarStoreDoUsuario(useFinancasStore)

export const reais = (v: number) => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
/** Sem centavos, para eixos e rótulos curtos */
export const reaisCurto = (v: number) => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 })

/** "2026-11" do mês atual deslocado em n meses */
export function chaveMes(n = 0, base = new Date()): string {
  const d = new Date(base.getFullYear(), base.getMonth() + n, 1)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
}

export const nomeMes = (chave: string, formato: 'short' | 'long' = 'short') =>
  new Date(`${chave}-01T12:00:00`).toLocaleDateString('pt-BR', { month: formato }).replace('.', '')

/** Totais de um mês (receitas, despesas e saldo) e as despesas por categoria, da maior para a menor. */
export function useMes(chave: string) {
  const lancamentos = useFinancasStore((s) => s.lancamentos)
  return useMemo(() => {
    const doMes = lancamentos.filter((l) => l.data.startsWith(chave))
    const soma = (tipo: TipoLancamento) => doMes.filter((l) => l.tipo === tipo).reduce((t, l) => t + l.valor, 0)
    const receitas = soma('receita')
    const despesas = soma('despesa')
    const porCategoria = new Map<string, number>()
    for (const l of doMes) if (l.tipo === 'despesa') porCategoria.set(l.categoria, (porCategoria.get(l.categoria) ?? 0) + l.valor)
    return {
      receitas,
      despesas,
      saldo: receitas - despesas,
      quantidade: doMes.length,
      categorias: [...porCategoria].sort((a, b) => b[1] - a[1]),
    }
  }, [lancamentos, chave])
}
