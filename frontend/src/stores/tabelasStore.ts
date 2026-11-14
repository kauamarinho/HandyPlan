import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { armazenamentoDoUsuario, registrarStoreDoUsuario } from '../lib/armazenamentoUsuario'
import type { Tabela } from '../lib/tabela'

interface Estado {
  /** widgetId -> tabela */
  tabelas: Record<string, Tabela>
  definir: (widgetId: string, tabela: Tabela) => void
}

/** Conteúdo dos widgets Tabela, um por instância. Fica com os dados locais do usuário, no navegador. */
export const useTabelasStore = create<Estado>()(
  persist(
    (set) => ({
      tabelas: {},
      definir: (widgetId, tabela) => set((s) => ({ tabelas: { ...s.tabelas, [widgetId]: tabela } })),
    }),
    { name: 'handyplan-tabelas', version: 1, storage: armazenamentoDoUsuario, skipHydration: true },
  ),
)

registrarStoreDoUsuario(useTabelasStore)
