import { create } from 'zustand'
import type { Tarefa } from '../types'

interface UiState {
  /** undefined = fechado, null = nova tarefa, Tarefa = edição */
  tarefaEmEdicao: Tarefa | null | undefined
  abrirNovaTarefa: () => void
  editarTarefa: (t: Tarefa) => void
  fecharFormTarefa: () => void
}

export const useUiStore = create<UiState>((set) => ({
  tarefaEmEdicao: undefined,
  abrirNovaTarefa: () => set({ tarefaEmEdicao: null }),
  editarTarefa: (t) => set({ tarefaEmEdicao: t }),
  fecharFormTarefa: () => set({ tarefaEmEdicao: undefined }),
}))
