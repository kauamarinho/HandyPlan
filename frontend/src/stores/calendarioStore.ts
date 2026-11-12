import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { armazenamentoDoUsuario, registrarStoreDoUsuario } from '../lib/armazenamentoUsuario'

export type Visao = 'dia' | 'semana' | 'mes' | 'trimestre' | 'ano' | 'lista'

export const VISOES: Visao[] = ['dia', 'semana', 'mes', 'trimestre', 'ano', 'lista']

interface Estado {
  /** id do widget -> visão escolhida: cada calendário da guia lembra a sua */
  porWidget: Record<string, Visao>
  definir: (widgetId: string, visao: Visao) => void
}

/** A visão de cada widget de calendário (mês, semana, ano, lista…). Fica com os dados locais do usuário. */
export const useCalendarioStore = create<Estado>()(
  persist(
    (set) => ({
      porWidget: {},
      definir: (id, visao) => set((s) => ({ porWidget: { ...s.porWidget, [id]: visao } })),
    }),
    { name: 'handyplan-calendario', version: 1, storage: armazenamentoDoUsuario, skipHydration: true },
  ),
)

registrarStoreDoUsuario(useCalendarioStore)
