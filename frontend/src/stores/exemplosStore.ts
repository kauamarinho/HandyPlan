import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { armazenamentoDoUsuario, registrarStoreDoUsuario } from '../lib/armazenamentoUsuario'

/** O que os dados de exemplo criaram para este usuário: é por esses ids que eles são removidos, e só eles. */
export interface RegistroDeExemplo {
  guias: string[]
  /** widgets das guias do usuário que o exemplo preencheu (estavam vazios) */
  widgets: string[]
  eventos: string[]
  lancamentos: string[]
  fixas: string[]
  tarefas: number[]
}

interface Estado {
  /** Já se decidiu (aplicar ou não) para este usuário: nunca se decide de novo, nem depois de remover */
  decidido: boolean
  /** Preenchido enquanto os dados de exemplo existem */
  registro: RegistroDeExemplo | null
  definir: (mudanca: Partial<Pick<Estado, 'decidido' | 'registro'>>) => void
}

/**
 * Controle dos dados de exemplo (visitantes veem o app cheio para entender o site; ao virar conta, somem).
 * Fica com os dados do usuário e sincroniza com o servidor: dá para remover de qualquer aparelho.
 */
export const useExemplosStore = create<Estado>()(
  persist(
    (set) => ({
      decidido: false,
      registro: null,
      definir: (mudanca) => set(mudanca),
    }),
    { name: 'handyplan-exemplo', version: 1, storage: armazenamentoDoUsuario, skipHydration: true },
  ),
)

registrarStoreDoUsuario(useExemplosStore)
