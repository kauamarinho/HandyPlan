import { create } from 'zustand'
import type { Tarefa } from '../types'

export type PeriodoDash = 7 | 30 | 90

interface UiState {
  /** Período dos gráficos da guia Handy, compartilhado entre eles */
  periodoDash: PeriodoDash
  definirPeriodoDash: (p: PeriodoDash) => void
  /** undefined = fechado, null = nova tarefa, Tarefa = edição */
  tarefaEmEdicao: Tarefa | null | undefined
  abrirNovaTarefa: () => void
  editarTarefa: (t: Tarefa) => void
  fecharFormTarefa: () => void
  /** Tarefa aguardando a confirmação de remoção */
  tarefaExcluindo: Tarefa | null
  pedirExclusaoTarefa: (t: Tarefa) => void
  fecharExclusaoTarefa: () => void
}

export const useUiStore = create<UiState>((set) => ({
  periodoDash: 30,
  definirPeriodoDash: (p) => set({ periodoDash: p }),
  tarefaEmEdicao: undefined,
  abrirNovaTarefa: () => set({ tarefaEmEdicao: null }),
  editarTarefa: (t) => set({ tarefaEmEdicao: t }),
  fecharFormTarefa: () => set({ tarefaEmEdicao: undefined }),
  tarefaExcluindo: null,
  pedirExclusaoTarefa: (t) => set({ tarefaExcluindo: t }),
  fecharExclusaoTarefa: () => set({ tarefaExcluindo: null }),
}))
