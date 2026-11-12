import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { armazenamentoDoUsuario, registrarStoreDoUsuario } from '../lib/armazenamentoUsuario'

export interface Contato {
  nome: string
  apelido: string
  telefone: string
  /** data URL já reduzida, ou vazio */
  foto: string
}

export const CONTATO_VAZIO: Contato = { nome: '', apelido: '', telefone: '', foto: '' }

interface Estado {
  /** id do widget -> contato (cada componente de contato guarda uma pessoa) */
  porWidget: Record<string, Contato>
  definir: (widgetId: string, contato: Contato) => void
}

export const useContatosStore = create<Estado>()(
  persist(
    (set) => ({
      porWidget: {},
      definir: (id, contato) => set((s) => ({ porWidget: { ...s.porWidget, [id]: contato } })),
    }),
    { name: 'handyplan-contatos', version: 1, storage: armazenamentoDoUsuario, skipHydration: true },
  ),
)

registrarStoreDoUsuario(useContatosStore)
