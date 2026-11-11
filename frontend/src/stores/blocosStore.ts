import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { armazenamentoDoUsuario, registrarStoreDoUsuario } from '../lib/armazenamentoUsuario'

/** Item de uma estrutura de tópicos: pode ter filhos, e os filhos também. */
export interface Topico {
  id: string
  texto: string
  aberto: boolean
  filhos: Topico[]
}

export interface ItemLista {
  id: string
  texto: string
  feito: boolean
}

export type TipoCampo = 'texto' | 'longo' | 'numero' | 'data' | 'email' | 'simNao'

export const TIPOS_CAMPO: Record<TipoCampo, string> = {
  texto: 'Texto curto',
  longo: 'Texto longo',
  numero: 'Número',
  data: 'Data',
  email: 'E-mail',
  simNao: 'Sim ou não',
}

export interface Campo {
  id: string
  rotulo: string
  tipo: TipoCampo
}

export interface Formulario {
  titulo: string
  campos: Campo[]
  /** id do campo -> resposta */
  respostas: Record<string, string>
  /** Para quem o formulário preenchido é enviado */
  email: string
}

export const FORMULARIO_PADRAO: Formulario = {
  titulo: 'Formulário',
  campos: [
    { id: 'nome', rotulo: 'Nome', tipo: 'texto' },
    { id: 'email', rotulo: 'E-mail', tipo: 'email' },
    { id: 'data', rotulo: 'Data', tipo: 'data' },
    { id: 'obs', rotulo: 'Observações', tipo: 'longo' },
  ],
  respostas: {},
  email: '',
}

export interface Arquivo {
  id: string
  nome: string
  /** tipo MIME */
  tipo: string
  /** bytes */
  tamanho: number
  /** data URL com o conteúdo */
  dados: string
}

interface Dados {
  topicos: Record<string, Topico[]>
  listas: Record<string, ItemLista[]>
  formularios: Record<string, Formulario>
  arquivos: Record<string, Arquivo[]>
}

interface Estado extends Dados {
  definir: <K extends keyof Dados>(tipo: K, widgetId: string, valor: Dados[K][string]) => void
}

/**
 * Conteúdo dos componentes livres (tópicos, lista, formulário e arquivos), um por instância do widget.
 * Fica com os dados locais do usuário, no navegador.
 */
export const useBlocosStore = create<Estado>()(
  persist(
    (set) => ({
      topicos: {},
      listas: {},
      formularios: {},
      arquivos: {},
      definir: (tipo, widgetId, valor) => set((s) => ({ [tipo]: { ...s[tipo], [widgetId]: valor } }) as Partial<Estado>),
    }),
    { name: 'handyplan-blocos', version: 1, storage: armazenamentoDoUsuario, skipHydration: true },
  ),
)

registrarStoreDoUsuario(useBlocosStore)
