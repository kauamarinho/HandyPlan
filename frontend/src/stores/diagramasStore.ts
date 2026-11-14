import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { armazenamentoDoUsuario, registrarStoreDoUsuario } from '../lib/armazenamentoUsuario'

interface Estado {
  /** widgetId -> código do diagrama */
  codigos: Record<string, string>
  definir: (widgetId: string, codigo: string) => void
}

/** Código dos widgets Diagrama, um por instância. Fica com os dados locais do usuário, no navegador. */
export const useDiagramasStore = create<Estado>()(
  persist(
    (set) => ({
      codigos: {},
      definir: (widgetId, codigo) => set((s) => ({ codigos: { ...s.codigos, [widgetId]: codigo } })),
    }),
    { name: 'handyplan-diagramas', version: 1, storage: armazenamentoDoUsuario, skipHydration: true },
  ),
)

registrarStoreDoUsuario(useDiagramasStore)
