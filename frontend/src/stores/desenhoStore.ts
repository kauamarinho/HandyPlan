import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { armazenamentoDoUsuario, registrarStoreDoUsuario } from '../lib/armazenamentoUsuario'
import { type Elemento, type Estilo, ESTILO_PADRAO, type TipoElemento } from '../lib/desenho'

/**
 * O desenho de cada área livre (formas, setas, lápis, texto e imagens), por guia. Fica com os dados locais do usuário
 * e sincroniza com o servidor, como os outros stores. Desfazer e refazer guardam fotos da lista na memória (não são salvos).
 */
interface Estado {
  porGuia: Record<string, Elemento[]>
  /** Troca o desenho da guia, registrando uma foto para desfazer */
  confirmar: (guiaId: string, elementos: Elemento[]) => void
  desfazer: (guiaId: string) => void
  refazer: (guiaId: string) => void
  limpar: (guiaId: string) => void
}

const LIMITE_HISTORICO = 100
const passado = new Map<string, Elemento[][]>()
const futuro = new Map<string, Elemento[][]>()

export const useDesenhoStore = create<Estado>()(
  persist(
    (set, get) => ({
      porGuia: {},
      confirmar: (guiaId, elementos) => {
        const antes = get().porGuia[guiaId] ?? []
        passado.set(guiaId, [...(passado.get(guiaId) ?? []), antes].slice(-LIMITE_HISTORICO))
        futuro.set(guiaId, [])
        set((s) => ({ porGuia: { ...s.porGuia, [guiaId]: elementos } }))
      },
      desfazer: (guiaId) => {
        const pilha = passado.get(guiaId) ?? []
        const anterior = pilha[pilha.length - 1]
        if (!anterior) return
        passado.set(guiaId, pilha.slice(0, -1))
        futuro.set(guiaId, [...(futuro.get(guiaId) ?? []), get().porGuia[guiaId] ?? []])
        set((s) => ({ porGuia: { ...s.porGuia, [guiaId]: anterior } }))
      },
      refazer: (guiaId) => {
        const pilha = futuro.get(guiaId) ?? []
        const proximo = pilha[pilha.length - 1]
        if (!proximo) return
        futuro.set(guiaId, pilha.slice(0, -1))
        passado.set(guiaId, [...(passado.get(guiaId) ?? []), get().porGuia[guiaId] ?? []])
        set((s) => ({ porGuia: { ...s.porGuia, [guiaId]: proximo } }))
      },
      limpar: (guiaId) => get().confirmar(guiaId, []),
    }),
    { name: 'handyplan-desenho', version: 1, storage: armazenamentoDoUsuario, skipHydration: true },
  ),
)
registrarStoreDoUsuario(useDesenhoStore)

/** Dá para desfazer ou refazer nesta guia? (lê as pilhas; chame junto com o desenho para reagir às mudanças) */
export const podeDesfazer = (guiaId: string) => (passado.get(guiaId)?.length ?? 0) > 0
export const podeRefazer = (guiaId: string) => (futuro.get(guiaId)?.length ?? 0) > 0

/** Estado só da tela (não é salvo): a ferramenta, a seleção e o estilo para o que vai ser desenhado. */
export type Ferramenta = 'mao' | 'selecao' | TipoElemento | 'borracha'

interface UiDesenho {
  ferramenta: Ferramenta
  /** Travada: a ferramenta continua depois de desenhar uma forma */
  travada: boolean
  selecao: string[]
  editandoTexto: string | null
  estilo: Estilo
  definir: (m: Partial<Omit<UiDesenho, 'definir'>>) => void
}

export const useDesenhoUi = create<UiDesenho>()((set) => ({
  ferramenta: 'selecao',
  travada: false,
  selecao: [],
  editandoTexto: null,
  estilo: ESTILO_PADRAO,
  definir: (m) => set(m),
}))
