import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { novoId } from './guiasStore'
import { armazenamentoDoUsuario, registrarStoreDoUsuario } from '../lib/armazenamentoUsuario'

export interface DespesaFixa {
  id: string
  descricao: string
  /** Em reais, sempre positivo */
  valor: number
  /** Dia do mês em que vence (1 a 31) */
  dia: number
}

interface Estado {
  fixas: DespesaFixa[]
  adicionar: (d: Omit<DespesaFixa, 'id'>) => void
  excluir: (id: string) => void
}

/** Despesas que se repetem todo mês (aluguel, internet, assinaturas): ficam só neste navegador, com os dados do usuário, e não vão para o servidor. */
export const useFixasStore = create<Estado>()(
  persist(
    (set) => ({
      fixas: [],
      adicionar: (d) => set((s) => ({ fixas: [...s.fixas, { id: novoId(), ...d }] })),
      excluir: (id) => set((s) => ({ fixas: s.fixas.filter((d) => d.id !== id) })),
    }),
    { name: 'handyplan-fixas', version: 1, storage: armazenamentoDoUsuario, skipHydration: true },
  ),
)

registrarStoreDoUsuario(useFixasStore)

const MS_DIA = 86400000

/** Quantos dias faltam para o próximo vencimento (0 = hoje). Em meses curtos, o dia 31 vence no último dia. */
export function diasParaVencer(dia: number, hoje = new Date()): number {
  const base = new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate())
  const alvo = (ano: number, mes: number) => new Date(ano, mes, Math.min(dia, new Date(ano, mes + 1, 0).getDate()))
  let vence = alvo(base.getFullYear(), base.getMonth())
  if (vence < base) vence = alvo(base.getFullYear(), base.getMonth() + 1)
  return Math.round((vence.getTime() - base.getTime()) / MS_DIA)
}
