import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { armazenamentoDoUsuario, registrarStoreDoUsuario } from '../lib/armazenamentoUsuario'

export interface Contato {
  nome: string
  apelido: string
  telefone: string
  /** data URL já reduzida, ou vazio */
  foto: string
  /** Recolhido: o cartão mostra só a foto e o nome; a seta abre o apelido e o telefone */
  recolhido?: boolean
}

/** Uma pessoa da lista de contatos (a lista guarda várias, cada uma com o próprio id). */
export interface ContatoDaLista extends Contato {
  id: string
}

export const CONTATO_VAZIO: Contato = { nome: '', apelido: '', telefone: '', foto: '' }

interface Estado {
  /** id do widget -> contato (cada componente de contato guarda uma pessoa) */
  porWidget: Record<string, Contato>
  definir: (widgetId: string, contato: Contato) => void
  /** id do widget -> pessoas da lista de contatos, na ordem em que foram adicionadas */
  listas: Record<string, ContatoDaLista[]>
  adicionarNaLista: (widgetId: string) => string
  atualizarNaLista: (widgetId: string, id: string, mudanca: Partial<Contato>) => void
  removerDaLista: (widgetId: string, id: string) => void
  /** id do widget -> se mostra uma pessoa ou a lista (o mesmo widget faz os dois) */
  modos: Record<string, ModoContato>
  definirModo: (widgetId: string, modo: ModoContato) => void
}

export type ModoContato = 'um' | 'lista'

const novoId = () => (crypto.randomUUID ? crypto.randomUUID() : String(Date.now() + Math.random()))

export const useContatosStore = create<Estado>()(
  persist(
    (set) => ({
      porWidget: {},
      definir: (id, contato) => set((s) => ({ porWidget: { ...s.porWidget, [id]: contato } })),
      listas: {},
      adicionarNaLista: (widgetId) => {
        const id = novoId()
        set((s) => ({ listas: { ...s.listas, [widgetId]: [...(s.listas[widgetId] ?? []), { ...CONTATO_VAZIO, id }] } }))
        return id
      },
      atualizarNaLista: (widgetId, id, mudanca) =>
        set((s) => ({ listas: { ...s.listas, [widgetId]: (s.listas[widgetId] ?? []).map((c) => (c.id === id ? { ...c, ...mudanca } : c)) } })),
      removerDaLista: (widgetId, id) =>
        set((s) => ({ listas: { ...s.listas, [widgetId]: (s.listas[widgetId] ?? []).filter((c) => c.id !== id) } })),
      modos: {},
      definirModo: (widgetId, modo) => set((s) => ({ modos: { ...s.modos, [widgetId]: modo } })),
    }),
    { name: 'handyplan-contatos', version: 1, storage: armazenamentoDoUsuario, skipHydration: true },
  ),
)

registrarStoreDoUsuario(useContatosStore)
