import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { novoId } from './guiasStore'
import { armazenamentoDoUsuario, registrarStoreDoUsuario } from '../lib/armazenamentoUsuario'

export interface Evento {
  id: string
  titulo: string
  /** ISO 8601 */
  inicio: string
  /** ISO 8601, sempre depois do início */
  fim: string
  /** Hex de CORES */
  cor: string
}

interface Estado {
  eventos: Evento[]
  salvar: (e: Omit<Evento, 'id'> & { id?: string }) => void
  excluir: (id: string) => void
}

/** Eventos ficam neste navegador, como as anotações. */
export const useEventosStore = create<Estado>()(
  persist(
    (set) => ({
      eventos: [],
      salvar: ({ id, ...dados }) =>
        set((s) => ({
          eventos: id
            ? s.eventos.map((e) => (e.id === id ? { ...e, ...dados } : e))
            : [...s.eventos, { id: novoId(), ...dados }],
        })),
      excluir: (id) => set((s) => ({ eventos: s.eventos.filter((e) => e.id !== id) })),
    }),
    { name: 'handyplan-eventos', version: 1, storage: armazenamentoDoUsuario, skipHydration: true },
  ),
)

registrarStoreDoUsuario(useEventosStore)
