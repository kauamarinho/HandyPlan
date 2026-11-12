import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { useMemo } from 'react'
import { armazenamentoDoUsuario, registrarStoreDoUsuario } from '../lib/armazenamentoUsuario'
import { inicioDoDia } from '../lib/datas'
import { useGuiasStore } from './guiasStore'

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

/**
 * A data em foco, compartilhada pelos calendários de uma mesma guia: navegar num move todos.
 * Não é salva: ao recarregar, todos voltam para hoje.
 */
export const useFocoCalendario = create<{ porGrupo: Record<string, number>; definir: (grupo: string, data: Date) => void }>()((set) => ({
  porGrupo: {},
  definir: (grupo, data) => set((s) => ({ porGrupo: { ...s.porGrupo, [grupo]: data.getTime() } })),
}))

/**
 * A data em foco do widget: a mesma para todos os widgets de datas da guia (calendário, programação semanal).
 * Fora de uma guia (prévias da galeria) cada widget tem a sua.
 */
export function useFocoDaGuia(widgetId: string) {
  const grupo = useGuiasStore((s) => s.guias.find((g) => g.widgets.some((w) => w.id === widgetId))?.id) ?? widgetId
  const ms = useFocoCalendario((s) => s.porGrupo[grupo]) ?? inicioDoDia(new Date()).getTime()
  const foco = useMemo(() => new Date(ms), [ms])
  return [foco, (d: Date) => useFocoCalendario.getState().definir(grupo, d)] as const
}
