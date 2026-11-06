import type { JSONContent } from '@tiptap/react'
import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { novoId } from './guiasStore'
import { armazenamentoDoUsuario, registrarStoreDoUsuario } from '../lib/armazenamentoUsuario'

export interface Pagina {
  id: string
  titulo: string
  /** Nome de um ícone de ICONES_PAGINA; toda página nasce com um */
  icone: string | null
  /** Id de uma capa de CAPAS; toda página nasce com uma */
  capa: string | null
  /** Página pai; null = raiz */
  paiId: string | null
  favorita: boolean
  /** Quando foi para a lixeira (ms); ausente/null = página normal */
  naLixeira?: number | null
  conteudo: JSONContent
  atualizadaEm: number
}

const docVazio = (): JSONContent => ({ type: 'doc', content: [{ type: 'paragraph' }] })

const paginaNova = (paiId: string | null = null): Pagina => ({
  id: novoId(),
  titulo: '',
  icone: 'FileText',
  capa: 'azul',
  paiId,
  favorita: false,
  conteudo: docVazio(),
  atualizadaEm: Date.now(),
})

const texto = (t: string): JSONContent[] => [{ type: 'text', text: t }]
const item = (t: string): JSONContent => ({ type: 'listItem', content: [{ type: 'paragraph', content: texto(t) }] })

const boasVindas = (): Pagina => ({
  ...paginaNova(),
  titulo: 'Bem-vindo às anotações',
  icone: 'Sparkles',
  capa: 'ceu',
  conteudo: {
    type: 'doc',
    content: [
      { type: 'paragraph', content: texto('Escreva livremente. Digite "/" para escolher um tipo de bloco.') },
      { type: 'heading', attrs: { level: 2 }, content: texto('Atalhos') },
      {
        type: 'bulletList',
        content: [
          item('"# ", "## " e "### " viram títulos'),
          item('"- " vira lista, "1. " vira numerada, "[ ] " vira tarefa'),
          item('"> " vira citação, "---" vira divisor, "```" vira código'),
          item('Selecione um texto para formatar; passe o mouse à esquerda de um bloco para arrastar'),
        ],
      },
      {
        type: 'taskList',
        content: [
          { type: 'taskItem', attrs: { checked: false }, content: [{ type: 'paragraph', content: texto('Experimente marcar esta tarefa') }] },
        ],
      },
    ],
  },
})

const titulo2 = (t: string): JSONContent => ({ type: 'heading', attrs: { level: 2 }, content: texto(t) })
const tarefasVazias = (): JSONContent => ({
  type: 'taskList',
  content: [{ type: 'taskItem', attrs: { checked: false }, content: [{ type: 'paragraph' }] }],
})

/** Modelos padronizados de página. */
export const MODELOS_PAGINA = [
  {
    id: 'estudo',
    titulo: 'Estudo',
    descricao: 'Tema, anotações e o que revisar',
    icone: 'GraduationCap',
    capa: 'indigo',
    conteudo: {
      type: 'doc',
      content: [
        titulo2('Tema'),
        { type: 'paragraph' },
        titulo2('Anotações'),
        { type: 'bulletList', content: [{ type: 'listItem', content: [{ type: 'paragraph' }] }] },
        titulo2('Para revisar'),
        tarefasVazias(),
      ],
    } as JSONContent,
  },
  {
    id: 'tarefas',
    titulo: 'Tarefas',
    descricao: 'O que fazer hoje e nesta semana',
    icone: 'ListTodo',
    capa: 'azul',
    conteudo: {
      type: 'doc',
      content: [titulo2('Hoje'), tarefasVazias(), titulo2('Esta semana'), tarefasVazias()],
    } as JSONContent,
  },
  {
    id: 'lista',
    titulo: 'Lista',
    descricao: 'Uma lista simples, para qualquer coisa',
    icone: 'List',
    capa: 'ceu',
    conteudo: {
      type: 'doc',
      content: [{ type: 'bulletList', content: [{ type: 'listItem', content: [{ type: 'paragraph' }] }] }],
    } as JSONContent,
  },
]

const paginasPadrao = (): Pagina[] =>
  MODELOS_PAGINA.map((m) => ({
    ...paginaNova(),
    titulo: m.titulo,
    icone: m.icone,
    capa: m.capa,
    conteudo: structuredClone(m.conteudo),
  }))

interface Estado {
  paginas: Pagina[]
  ativaId: string
  definirAtiva: (id: string) => void
  /** Cria e abre uma página. Devolve o id. */
  novaPagina: (paiId?: string | null) => string
  /** Exclui de vez a página e todas as suas subpáginas. */
  excluirPagina: (id: string) => void
  /** Manda a página (e as subpáginas) para a lixeira; dá para restaurar depois. */
  moverParaLixeira: (id: string) => void
  /** Tira da lixeira; se o pai continuar lá, a página volta para a raiz. */
  restaurar: (id: string) => void
  /** Copia a página e as subpáginas, logo abaixo da original, e abre a cópia. */
  duplicar: (id: string) => void
  alternarFavorita: (id: string) => void
  atualizar: (id: string, patch: Partial<Omit<Pagina, 'id' | 'atualizadaEm'>>) => void
}

/** Página fora da lixeira. */
export const ativa = (p: Pagina) => !p.naLixeira

/** A página e seus descendentes. */
export function comDescendentes(paginas: Pagina[], id: string): Set<string> {
  const ids = new Set([id])
  let mudou = true
  while (mudou) {
    mudou = false
    for (const p of paginas) {
      if (p.paiId && ids.has(p.paiId) && !ids.has(p.id)) {
        ids.add(p.id)
        mudou = true
      }
    }
  }
  return ids
}

const iniciais = [...paginasPadrao(), boasVindas()]

export const useNotasStore = create<Estado>()(
  persist(
    (set) => ({
      paginas: iniciais,
      ativaId: iniciais[0].id,
      definirAtiva: (id) => set({ ativaId: id }),
      novaPagina: (paiId = null) => {
        const p = paginaNova(paiId)
        set((s) => ({ paginas: [...s.paginas, p], ativaId: p.id }))
        return p.id
      },
      excluirPagina: (id) =>
        set((s) => {
          const fora = comDescendentes(s.paginas, id)
          let paginas = s.paginas.filter((p) => !fora.has(p.id))
          if (!paginas.some(ativa)) paginas = [...paginas, paginaNova()]
          return { paginas, ativaId: fora.has(s.ativaId) ? (paginas.find(ativa) ?? paginas[0]).id : s.ativaId }
        }),
      moverParaLixeira: (id) =>
        set((s) => {
          const ids = comDescendentes(s.paginas, id)
          const agora = Date.now()
          let paginas = s.paginas.map((p) => (ids.has(p.id) && !p.naLixeira ? { ...p, naLixeira: agora } : p))
          // Sempre sobra pelo menos uma página fora da lixeira
          if (!paginas.some(ativa)) paginas = [...paginas, paginaNova()]
          return { paginas, ativaId: ids.has(s.ativaId) ? (paginas.find(ativa) ?? paginas[0]).id : s.ativaId }
        }),
      restaurar: (id) =>
        set((s) => {
          const ids = comDescendentes(s.paginas, id)
          const alvo = s.paginas.find((p) => p.id === id)
          const paiNaLixeira = alvo?.paiId ? s.paginas.some((p) => p.id === alvo.paiId && p.naLixeira) : false
          return {
            paginas: s.paginas.map((p) =>
              ids.has(p.id) ? { ...p, naLixeira: null, paiId: p.id === id && paiNaLixeira ? null : p.paiId } : p,
            ),
            ativaId: id,
          }
        }),
      duplicar: (id) =>
        set((s) => {
          const ids = comDescendentes(s.paginas, id)
          const novos = new Map<string, string>()
          for (const pid of ids) novos.set(pid, novoId())
          const copias = s.paginas
            .filter((p) => ids.has(p.id) && !p.naLixeira)
            .map((p) => ({
              ...structuredClone(p),
              id: novos.get(p.id) as string,
              paiId: p.id === id ? p.paiId : (novos.get(p.paiId ?? '') ?? p.paiId),
              titulo: p.id === id ? `${p.titulo || 'Sem título'} (cópia)` : p.titulo,
              favorita: false,
              atualizadaEm: Date.now(),
            }))
          const i = s.paginas.findIndex((p) => p.id === id)
          const paginas = [...s.paginas.slice(0, i + 1), ...copias, ...s.paginas.slice(i + 1)]
          return { paginas, ativaId: novos.get(id) as string }
        }),
      alternarFavorita: (id) =>
        set((s) => ({ paginas: s.paginas.map((p) => (p.id === id ? { ...p, favorita: !p.favorita } : p)) })),
      atualizar: (id, patch) =>
        set((s) => ({ paginas: s.paginas.map((p) => (p.id === id ? { ...p, ...patch, atualizadaEm: Date.now() } : p)) })),
    }),
    {
      name: 'handyplan-notas',
      storage: armazenamentoDoUsuario,
      skipHydration: true,
      version: 3,
      // v1 guardava uma lista própria de blocos; v2 guarda o documento do editor (TipTap) e a árvore de páginas;
      // v3 ganhou as páginas padrão, e toda página passa a ter ícone e fundo.
      migrate: (persistido, versao) => {
        const p = persistido as { paginas: (Pagina & { blocos?: BlocoV1[] })[]; ativaId: string }
        if (versao < 2) {
          p.paginas = p.paginas.map((pg) => ({
            id: pg.id,
            titulo: pg.titulo,
            icone: null,
            capa: null,
            paiId: null,
            favorita: false,
            conteudo: blocosParaDoc(pg.blocos ?? []),
            atualizadaEm: pg.atualizadaEm,
          }))
        }
        if (versao < 3) {
          const existentes = p.paginas.map((pg) => ({ ...pg, icone: pg.icone ?? 'FileText', capa: pg.capa ?? 'azul' }))
          const padrao = paginasPadrao()
          p.paginas = [...padrao, ...existentes]
          p.ativaId = padrao[0].id
        }
        return p
      },
    },
  ),
)

interface BlocoV1 {
  tipo: string
  texto: string
  feito?: boolean
}

function blocosParaDoc(blocos: BlocoV1[]): JSONContent {
  const content: JSONContent[] = []
  const par = (t: string): JSONContent => (t ? { type: 'paragraph', content: texto(t) } : { type: 'paragraph' })
  // Itens seguidos do mesmo tipo entram na mesma lista.
  const naLista = (tipo: string, filho: JSONContent) => {
    const ultimo = content[content.length - 1]
    if (ultimo?.type === tipo) ultimo.content!.push(filho)
    else content.push({ type: tipo, content: [filho] })
  }
  for (const b of blocos) {
    if (b.tipo === 'h1' || b.tipo === 'h2' || b.tipo === 'h3') {
      content.push({ type: 'heading', attrs: { level: Number(b.tipo[1]) }, ...(b.texto ? { content: texto(b.texto) } : {}) })
    } else if (b.tipo === 'lista') naLista('bulletList', { type: 'listItem', content: [par(b.texto)] })
    else if (b.tipo === 'todo') naLista('taskList', { type: 'taskItem', attrs: { checked: !!b.feito }, content: [par(b.texto)] })
    else if (b.tipo === 'citacao') content.push({ type: 'blockquote', content: [par(b.texto)] })
    else if (b.tipo === 'divisor') content.push({ type: 'horizontalRule' })
    else content.push(par(b.texto))
  }
  return { type: 'doc', content: content.length ? content : [{ type: 'paragraph' }] }
}

registrarStoreDoUsuario(useNotasStore)
