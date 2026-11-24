import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { armazenamentoDoUsuario, registrarStoreDoUsuario } from '../lib/armazenamentoUsuario'
import { novoId } from '../lib/desenho'

/** Um agente que o usuário criou: ícone (um dos de agentes.config), nome e descrição livres. */
export interface AgenteDoUsuario {
  id: string
  /** Caminho do ícone escolhido; vazio usa o avatar padrão de perfil */
  icone: string
  nome: string
  descricao: string
  /** No cartão individual: mostra só o avatar e o nome (a seta abre a descrição) */
  recolhido?: boolean
}

/** Como o widget aparece: um assistente em cartão, ou vários em lista (cada forma guarda os próprios assistentes) */
export type ModoAssistente = 'um' | 'lista'

/** Chave dos dados do cartão individual de um widget: separada da lista, como no Contato */
export const chaveDoUm = (widgetId: string) => `${widgetId}:um`

interface Estado {
  /** Os agentes de cada widget Agentes */
  porWidget: Record<string, AgenteDoUsuario[]>
  /** O modo escolhido de cada widget; sem escolha, vale 'lista' se ele já tinha assistentes, senão 'um' */
  modos: Record<string, ModoAssistente>
  definirModo: (widgetId: string, modo: ModoAssistente) => void
  /** Cria um agente vazio e devolve o id */
  adicionar: (widgetId: string) => string
  editar: (widgetId: string, id: string, mudanca: Partial<Omit<AgenteDoUsuario, 'id'>>) => void
  remover: (widgetId: string, id: string) => void
}

export const MAX_AGENTES = 60

/** Os agentes de cada widget; ficam com os dados locais do usuário e sincronizam com o servidor, como os outros stores. */
export const useAgentesStore = create<Estado>()(
  persist(
    (set, get) => ({
      porWidget: {},
      modos: {},
      definirModo: (widgetId, modo) => set((s) => ({ modos: { ...s.modos, [widgetId]: modo } })),
      adicionar: (widgetId) => {
        const id = novoId()
        const lista = get().porWidget[widgetId] ?? []
        if (lista.length >= MAX_AGENTES) return lista[lista.length - 1].id
        set((s) => ({ porWidget: { ...s.porWidget, [widgetId]: [...lista, { id, icone: '', nome: '', descricao: '' }] } }))
        return id
      },
      editar: (widgetId, id, m) => set((s) => ({ porWidget: { ...s.porWidget, [widgetId]: (s.porWidget[widgetId] ?? []).map((a) => (a.id === id ? { ...a, ...m } : a)) } })),
      remover: (widgetId, id) => set((s) => ({ porWidget: { ...s.porWidget, [widgetId]: (s.porWidget[widgetId] ?? []).filter((a) => a.id !== id) } })),
    }),
    { name: 'handyplan-agentes', version: 1, storage: armazenamentoDoUsuario, skipHydration: true },
  ),
)
registrarStoreDoUsuario(useAgentesStore)
