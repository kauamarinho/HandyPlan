import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { armazenamentoDoUsuario, registrarStoreDoUsuario } from '../lib/armazenamentoUsuario'
import type { Quadro } from '../lib/kanban'
import type { Matriz } from '../lib/matriz'

interface EstadoKanban {
  /** widgetId -> quadro */
  quadros: Record<string, Quadro>
  definir: (widgetId: string, quadro: Quadro) => void
}

interface EstadoMatriz {
  /** widgetId -> matriz */
  matrizes: Record<string, Matriz>
  definir: (widgetId: string, matriz: Matriz) => void
}

/** Conteúdo dos widgets Kanban, um por instância. Fica com os dados locais do usuário, no navegador. */
export const useKanbanStore = create<EstadoKanban>()(
  persist(
    (set) => ({
      quadros: {},
      definir: (widgetId, quadro) => set((s) => ({ quadros: { ...s.quadros, [widgetId]: quadro } })),
    }),
    { name: 'handyplan-kanban', version: 1, storage: armazenamentoDoUsuario, skipHydration: true },
  ),
)

/** Conteúdo dos widgets Matriz, um por instância. */
export const useMatrizStore = create<EstadoMatriz>()(
  persist(
    (set) => ({
      matrizes: {},
      definir: (widgetId, matriz) => set((s) => ({ matrizes: { ...s.matrizes, [widgetId]: matriz } })),
    }),
    { name: 'handyplan-matriz', version: 1, storage: armazenamentoDoUsuario, skipHydration: true },
  ),
)

registrarStoreDoUsuario(useKanbanStore)
registrarStoreDoUsuario(useMatrizStore)
