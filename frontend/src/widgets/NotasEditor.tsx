import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { Extension, Node as NoTipTap, mergeAttributes, type Editor, type Range } from '@tiptap/core'
import {
  EditorContent,
  NodeViewContent,
  NodeViewWrapper,
  ReactNodeViewRenderer,
  useEditor,
  useEditorState,
  type NodeViewProps,
} from '@tiptap/react'
import { BubbleMenu } from '@tiptap/react/menus'
import StarterKit from '@tiptap/starter-kit'
import { TaskItem, TaskList } from '@tiptap/extension-list'
import { Placeholder } from '@tiptap/extensions'
import { Details, DetailsContent, DetailsSummary } from '@tiptap/extension-details'
import Highlight from '@tiptap/extension-highlight'
import DragHandle from '@tiptap/extension-drag-handle-react'
import Suggestion from '@tiptap/suggestion'
import {
  Bold, ChevronRight, Code, Copy, FileText, GripVertical, Heading1, Heading2, Heading3, Highlighter, ImagePlus, Italic,
  Lightbulb, Link2, List, ListChecks, ListOrdered, Minus, PanelLeft, Plus, Quote, SmilePlus, SquareChevronRight,
  Star, Strikethrough, Trash2, Type, Underline, X, type LucideIcon,
} from 'lucide-react'
import { CAPAS, ICONES_PAGINA, IconePagina } from './Notas'
import { MODELOS_PAGINA, useNotasStore, type Pagina } from '../stores/notasStore'

// ---- nós próprios ----

function VistaDestaque() {
  return (
    <NodeViewWrapper className="destaque">
      <span contentEditable={false} className="mt-0.5 shrink-0"><Lightbulb aria-hidden className="size-5 text-amber-500" /></span>
      <NodeViewContent className="min-w-0 flex-1" />
    </NodeViewWrapper>
  )
}

const Destaque = NoTipTap.create({
  name: 'destaque',
  group: 'block',
  content: 'block+',
  defining: true,
  parseHTML: () => [{ tag: 'div[data-destaque]' }],
  renderHTML: ({ HTMLAttributes }) => ['div', mergeAttributes(HTMLAttributes, { 'data-destaque': '' }), 0],
  addNodeView: () => ReactNodeViewRenderer(VistaDestaque),
})

function VistaSubpagina({ node }: NodeViewProps) {
  const pagina = useNotasStore((s) => s.paginas.find((p) => p.id === node.attrs.id))
  const definirAtiva = useNotasStore((s) => s.definirAtiva)
  return (
    <NodeViewWrapper contentEditable={false}>
      <button type="button"
        disabled={!pagina}
        onClick={() => pagina && definirAtiva(pagina.id)}
        className="flex w-full items-center gap-2 rounded px-1 py-1 text-left font-medium transition hover:bg-slate-100 disabled:text-slate-400"
      >
        {pagina ? <IconePagina pagina={pagina} /> : <FileText aria-hidden className="size-4" />}
        <span className="truncate underline decoration-slate-300 underline-offset-4">
          {pagina ? pagina.titulo || 'Sem título' : 'Página excluída'}
        </span>
      </button>
    </NodeViewWrapper>
  )
}

const Subpagina = NoTipTap.create({
  name: 'subpagina',
  group: 'block',
  atom: true,
  addAttributes: () => ({ id: { default: null } }),
  parseHTML: () => [{ tag: 'div[data-subpagina]' }],
  renderHTML: ({ HTMLAttributes }) => ['div', mergeAttributes(HTMLAttributes, { 'data-subpagina': '' })],
  addNodeView: () => ReactNodeViewRenderer(VistaSubpagina),
})

// ---- menu "/" ----

interface Comando {
  rotulo: string
  dica: string
  busca: string
  Icone: LucideIcon
  acao: (editor: Editor, range: Range, paginaId: string) => void
}

const COMANDOS: Comando[] = [
  { rotulo: 'Texto', dica: 'Comece a escrever em texto simples', busca: 'paragrafo', Icone: Type, acao: (e, r) => e.chain().focus().deleteRange(r).setParagraph().run() },
  { rotulo: 'Título 1', dica: 'Título de seção grande', busca: 'h1 heading', Icone: Heading1, acao: (e, r) => e.chain().focus().deleteRange(r).setHeading({ level: 1 }).run() },
  { rotulo: 'Título 2', dica: 'Título de seção médio', busca: 'h2 heading', Icone: Heading2, acao: (e, r) => e.chain().focus().deleteRange(r).setHeading({ level: 2 }).run() },
  { rotulo: 'Título 3', dica: 'Título de seção pequeno', busca: 'h3 heading', Icone: Heading3, acao: (e, r) => e.chain().focus().deleteRange(r).setHeading({ level: 3 }).run() },
  { rotulo: 'Lista com marcadores', dica: 'Crie uma lista simples', busca: 'bullet', Icone: List, acao: (e, r) => e.chain().focus().deleteRange(r).toggleBulletList().run() },
  { rotulo: 'Lista numerada', dica: 'Crie uma lista com números', busca: 'ordenada', Icone: ListOrdered, acao: (e, r) => e.chain().focus().deleteRange(r).toggleOrderedList().run() },
  { rotulo: 'Lista de tarefas', dica: 'Acompanhe tarefas com caixas de seleção', busca: 'todo checkbox', Icone: ListChecks, acao: (e, r) => e.chain().focus().deleteRange(r).toggleTaskList().run() },
  { rotulo: 'Alternância', dica: 'Conteúdo que abre e fecha', busca: 'toggle recolher', Icone: SquareChevronRight, acao: (e, r) => e.chain().focus().deleteRange(r).setDetails().run() },
  { rotulo: 'Citação', dica: 'Destaque uma citação', busca: 'quote', Icone: Quote, acao: (e, r) => e.chain().focus().deleteRange(r).toggleBlockquote().run() },
  { rotulo: 'Destaque', dica: 'Faça o texto se sobressair', busca: 'callout aviso', Icone: Lightbulb, acao: (e, r) => e.chain().focus().deleteRange(r).insertContent({ type: 'destaque', content: [{ type: 'paragraph' }] }).run() },
  { rotulo: 'Código', dica: 'Bloco de código', busca: 'code', Icone: Code, acao: (e, r) => e.chain().focus().deleteRange(r).toggleCodeBlock().run() },
  { rotulo: 'Divisor', dica: 'Separe blocos com uma linha', busca: 'linha hr', Icone: Minus, acao: (e, r) => e.chain().focus().deleteRange(r).setHorizontalRule().run() },
  {
    rotulo: 'Página',
    dica: 'Crie uma subpágina aqui dentro',
    busca: 'subpagina',
    Icone: FileText,
    acao: (e, r, paginaId) => {
      const id = useNotasStore.getState().novaPagina(paginaId)
      e.chain().focus().deleteRange(r).insertContent({ type: 'subpagina', attrs: { id } }).run()
    },
  },
]

const semAcento = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()

interface EstadoMenu {
  itens: Comando[]
  rect: DOMRect | null
  escolher: (c: Comando) => void
}

interface ControleMenu {
  mudar: (m: EstadoMenu | null) => void
  tecla: (e: KeyboardEvent) => boolean
}

const MenuBarra = Extension.create<{ controle: ControleMenu | null; paginaId: string }>({
  name: 'menuBarra',
  addOptions: () => ({ controle: null, paginaId: '' }),
  addProseMirrorPlugins() {
    const { controle, paginaId } = this.options
    return [
      Suggestion<Comando, Comando>({
        editor: this.editor,
        char: '/',
        allow: ({ state, range }) => !state.doc.resolve(range.from).parent.type.spec.code,
        items: ({ query }) => {
          const q = semAcento(query)
          return COMANDOS.filter((c) => semAcento(`${c.rotulo} ${c.busca}`).includes(q))
        },
        command: ({ editor, range, props }) => props.acao(editor, range, paginaId),
        render: () => {
          const publicar = (p: { items: Comando[]; clientRect?: (() => DOMRect | null) | null; command: (c: Comando) => void }) =>
            controle?.mudar({ itens: p.items, rect: p.clientRect?.() ?? null, escolher: p.command })
          return {
            onStart: publicar,
            onUpdate: publicar,
            onKeyDown: ({ event }) => controle?.tecla(event) ?? false,
            onExit: () => controle?.mudar(null),
          }
        },
      }),
    ]
  },
})

function MenuComandos({ menu, sel }: { menu: EstadoMenu; sel: number }) {
  const lista = useRef<HTMLUListElement>(null)
  // biome-ignore lint/correctness/useExhaustiveDependencies: rola até o item quando a seleção muda
  useEffect(() => {
    lista.current?.querySelector('[data-sel="true"]')?.scrollIntoView({ block: 'nearest' })
  }, [sel])
  if (!menu.rect) return null
  const ALTURA = 320
  const abaixo = menu.rect.bottom + ALTURA + 8 < window.innerHeight
  return createPortal(
    <div
      role="listbox"
      aria-label="Tipos de bloco"
      onMouseDown={(e) => e.preventDefault()}
      className="fixed z-[60] w-72 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl"
      style={{
        left: Math.min(menu.rect.left, window.innerWidth - 300),
        ...(abaixo ? { top: menu.rect.bottom + 6 } : { bottom: window.innerHeight - menu.rect.top + 6 }),
      }}
    >
      <p className="px-3 pb-1 pt-2 text-xs font-medium text-slate-500">Blocos</p>
      <ul ref={lista} className="max-h-72 overflow-y-auto p-1">
        {menu.itens.length === 0 && <li className="px-3 py-2 text-sm text-slate-500">Nada encontrado</li>}
        {menu.itens.map((c, i) => (
          <li key={c.rotulo}>
            <button type="button"
              data-sel={i === sel}
              onClick={() => menu.escolher(c)}
              className={`flex w-full items-center gap-3 rounded-lg px-2 py-1.5 text-left ${i === sel ? 'bg-slate-100' : 'hover:bg-slate-50'}`}
            >
              <span className="flex size-9 shrink-0 items-center justify-center rounded-md border border-slate-200 bg-white text-slate-600">
                <c.Icone aria-hidden className="size-4" />
              </span>
              <span className="min-w-0">
                <span className="block text-sm font-medium">{c.rotulo}</span>
                <span className="block truncate text-xs text-slate-500">{c.dica}</span>
              </span>
            </button>
          </li>
        ))}
      </ul>
    </div>,
    document.body,
  )
}

// ---- barra de formatação ----

const MARCADORES = ['#fde68a80', '#bfdbfe80', '#bbf7d080', '#fbcfe880', '#ddd6fe80']

// Fora da BarraFormatacao: declarado lá dentro, viraria um componente novo (e remontaria) a cada render.
function Botao({ rotulo, ligado, onClick, children }: { rotulo: string; ligado?: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      aria-label={rotulo}
      aria-pressed={ligado}
      title={rotulo}
      onMouseDown={(e) => e.preventDefault()}
      onClick={onClick}
      className={`flex size-7 items-center justify-center rounded transition hover:bg-slate-100 ${ligado ? 'text-blue-600' : 'text-slate-600'}`}
    >
      {children}
    </button>
  )
}

function BarraFormatacao({ editor }: { editor: Editor }) {
  const ativo = useEditorState({
    editor,
    selector: ({ editor: e }) => ({
      bold: e.isActive('bold'),
      italic: e.isActive('italic'),
      underline: e.isActive('underline'),
      strike: e.isActive('strike'),
      code: e.isActive('code'),
      link: e.isActive('link'),
    }),
  })
  const [modo, setModo] = useState<'normal' | 'link' | 'cor'>('normal')
  const [url, setUrl] = useState('')
  // Objeto estável: um novo a cada render faz o BubbleMenu despachar uma transação a cada render.
  const opcoesMenu = useMemo(() => ({ onHide: () => setModo('normal') }), [])

  function aplicarLink() {
    const u = url.trim()
    // só esquemas seguros: um "javascript:" colado aqui viraria um link executável
    if (u) {
      const href = /^(https?:|mailto:)/i.test(u) ? u : `https://${u}`
      editor.chain().focus().extendMarkRange('link').setLink({ href }).run()
    }
    setUrl('')
    setModo('normal')
  }

  return (
    <BubbleMenu editor={editor} options={opcoesMenu} className="flex items-center gap-0.5 rounded-lg border border-slate-200 bg-white p-1 shadow-lg">
      {modo === 'link' && (
        <input
          autoFocus
          aria-label="Endereço do link"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault()
              aplicarLink()
            } else if (e.key === 'Escape') setModo('normal')
          }}
          placeholder="Cole o link e pressione Enter"
          className="w-56 bg-transparent px-2 py-1 text-sm outline-none placeholder:text-slate-400"
        />
      )}
      {modo === 'cor' && (
        <>
          {MARCADORES.map((color) => (
            <button
              key={color}
              type="button"
              aria-label={`Marcador ${color}`}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => {
                editor.chain().focus().toggleHighlight({ color }).run()
                setModo('normal')
              }}
              className="size-6 rounded border border-slate-200"
              style={{ backgroundColor: color }}
            />
          ))}
          <Botao
            rotulo="Remover marcador"
            onClick={() => {
              editor.chain().focus().unsetHighlight().run()
              setModo('normal')
            }}
          >
            <X aria-hidden className="size-4" />
          </Botao>
        </>
      )}
      {modo === 'normal' && (
        <>
          <Botao rotulo="Negrito" ligado={ativo.bold} onClick={() => editor.chain().focus().toggleBold().run()}><Bold aria-hidden className="size-4" /></Botao>
          <Botao rotulo="Itálico" ligado={ativo.italic} onClick={() => editor.chain().focus().toggleItalic().run()}><Italic aria-hidden className="size-4" /></Botao>
          <Botao rotulo="Sublinhado" ligado={ativo.underline} onClick={() => editor.chain().focus().toggleUnderline().run()}><Underline aria-hidden className="size-4" /></Botao>
          <Botao rotulo="Tachado" ligado={ativo.strike} onClick={() => editor.chain().focus().toggleStrike().run()}><Strikethrough aria-hidden className="size-4" /></Botao>
          <Botao rotulo="Código" ligado={ativo.code} onClick={() => editor.chain().focus().toggleCode().run()}><Code aria-hidden className="size-4" /></Botao>
          <span className="mx-0.5 h-5 w-px bg-slate-200" />
          <Botao
            rotulo={ativo.link ? 'Remover link' : 'Adicionar link'}
            ligado={ativo.link}
            onClick={() => (ativo.link ? editor.chain().focus().unsetLink().run() : setModo('link'))}
          >
            <Link2 aria-hidden className="size-4" />
          </Botao>
          <Botao rotulo="Marcador de texto" onClick={() => setModo('cor')}><Highlighter aria-hidden className="size-4" /></Botao>
        </>
      )}
    </BubbleMenu>
  )
}

// ---- alça dos blocos ----

function AlcaBloco({ editor }: { editor: Editor }) {
  const pos = useRef(-1)
  const [menu, setMenu] = useState(false)

  useEffect(() => {
    // Mantém a alça visível enquanto o menu está aberto. Só depois de montar: o comando vem da própria alça.
    if (!menu) return
    editor.view.dispatch(editor.state.tr.setMeta('lockDragHandle', true))
    return () => {
      if (!editor.isDestroyed) editor.view.dispatch(editor.state.tr.setMeta('lockDragHandle', false))
    }
  }, [menu, editor])

  // Clique fora fecha o menu da alça.
  const areaMenu = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!menu) return
    const aoClicar = (e: PointerEvent) => {
      if (!areaMenu.current?.contains(e.target as globalThis.Node)) setMenu(false)
    }
    document.addEventListener('pointerdown', aoClicar)
    return () => document.removeEventListener('pointerdown', aoClicar)
  }, [menu])

  const blocoAtual = () => (pos.current >= 0 ? editor.state.doc.nodeAt(pos.current) : null)

  function adicionarAbaixo() {
    const no = blocoAtual()
    if (!no) return
    const fim = pos.current + no.nodeSize
    // Insere "/" num parágrafo novo: é o que abre o menu de blocos, como no Notion.
    editor.chain().insertContentAt(fim, { type: 'paragraph', content: [{ type: 'text', text: '/' }] }).focus(fim + 2).run()
  }

  function duplicar() {
    const no = blocoAtual()
    if (no) editor.chain().insertContentAt(pos.current + no.nodeSize, no.toJSON()).run()
    setMenu(false)
  }

  function excluir() {
    const no = blocoAtual()
    if (no) editor.chain().deleteRange({ from: pos.current, to: pos.current + no.nodeSize }).run()
    setMenu(false)
  }

  const classe = 'flex size-6 items-center justify-center rounded text-slate-400 transition hover:bg-slate-100 hover:text-slate-700'
  return (
    <DragHandle
      editor={editor}
      onNodeChange={({ pos: p }) => {
        pos.current = p
      }}
    >
      <div ref={areaMenu} className="relative flex items-center pr-1">
        <button type="button" aria-label="Adicionar bloco abaixo" title="Adicionar bloco abaixo" onClick={adicionarAbaixo} className={classe}>
          <Plus aria-hidden className="size-4" />
        </button>
        <button
          type="button"
          aria-label="Arraste para mover; clique para ver opções"
          title="Arraste para mover; clique para ver opções"
          aria-expanded={menu}
          onClick={() => setMenu(!menu)}
          className={`${classe} cursor-grab active:cursor-grabbing`}
        >
          <GripVertical aria-hidden className="size-4" />
        </button>
        {menu && (
          <div className="absolute right-full top-0 z-50 mr-1 w-36 rounded-lg border border-slate-200 bg-white p-1 text-sm shadow-lg">
            <button type="button" onClick={duplicar} className="flex w-full items-center gap-2 rounded px-2 py-1 hover:bg-slate-100">
              <Copy aria-hidden className="size-4 text-slate-500" /> Duplicar
            </button>
            <button type="button" onClick={excluir} className="flex w-full items-center gap-2 rounded px-2 py-1 text-red-600 hover:bg-slate-100">
              <Trash2 aria-hidden className="size-4" /> Excluir
            </button>
          </div>
        )}
      </div>
    </DragHandle>
  )
}

// ---- editor ----

function editadoHa(ms: number): string {
  const min = Math.round((Date.now() - ms) / 60000)
  if (min < 1) return 'Editado agora'
  if (min < 60) return `Editado há ${min} min`
  if (min < 1440) return `Editado há ${Math.round(min / 60)} h`
  return `Editado em ${new Date(ms).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' })}`
}

export function NotasEditor({ pagina, painelAberto, abrirPainel }: { pagina: Pagina; painelAberto: boolean; abrirPainel: () => void }) {
  const atualizar = useNotasStore((s) => s.atualizar)
  const definirAtiva = useNotasStore((s) => s.definirAtiva)
  const paginas = useNotasStore((s) => s.paginas)
  const [menu, setMenu] = useState<EstadoMenu | null>(null)
  const [sel, setSel] = useState(0)
  const [escolhendo, setEscolhendo] = useState<'icone' | 'capa' | null>(null)
  const titulo = useRef<HTMLTextAreaElement>(null)

  // A extensão vive fora do ciclo de render do React; lê o estado atual por esta ref.
  const atual = useRef({ menu, sel })
  atual.current = { menu, sel }
  const controle = useMemo<ControleMenu>(
    () => ({
      mudar: (m) => {
        setMenu(m)
        setSel(0)
      },
      tecla: (e) => {
        const { menu: m, sel: s } = atual.current
        if (!m) return false
        const n = m.itens.length || 1
        if (e.key === 'ArrowDown') {
          setSel((s + 1) % n)
          return true
        }
        if (e.key === 'ArrowUp') {
          setSel((s + n - 1) % n)
          return true
        }
        if (e.key === 'Enter') {
          const c = m.itens[Math.min(s, m.itens.length - 1)]
          if (c) m.escolher(c)
          return true
        }
        if (e.key === 'Escape') {
          setMenu(null)
          return true
        }
        return false
      },
    }),
    [],
  )

  // Gravar a cada tecla pesaria no localStorage: agrupa e garante a última versão ao trocar de página.
  const pendente = useRef<ReturnType<typeof setTimeout>>(undefined)
  const salvarAgora = useRef<(() => void) | null>(null)

  const editor = useEditor({
    extensions: [
      StarterKit.configure({ link: { openOnClick: false, autolink: true, protocols: ['http', 'https', 'mailto'] } }),
      TaskList,
      TaskItem.configure({ nested: true }),
      Highlight.configure({ multicolor: true }),
      Details.configure({ persist: true, HTMLAttributes: { class: 'alternancia' } }),
      DetailsSummary,
      DetailsContent,
      Destaque,
      Subpagina,
      MenuBarra.configure({ controle, paginaId: pagina.id }),
      Placeholder.configure({
        includeChildren: true,
        placeholder: ({ node }) => {
          if (node.type.name === 'heading') return `Título ${node.attrs.level}`
          if (node.type.name === 'detailsSummary') return 'Alternância'
          return 'Digite "/" para ver os comandos'
        },
      }),
    ],
    content: pagina.conteudo,
    editorProps: { attributes: { class: 'editor-notas', 'aria-label': 'Conteúdo da página' } },
    onUpdate: ({ editor: e }) => {
      salvarAgora.current = () => atualizar(pagina.id, { conteudo: e.getJSON() })
      clearTimeout(pendente.current)
      pendente.current = setTimeout(() => {
        salvarAgora.current?.()
        salvarAgora.current = null
      }, 400)
    },
  })

  useEffect(
    () => () => {
      clearTimeout(pendente.current)
      salvarAgora.current?.()
      salvarAgora.current = null
    },
    [],
  )

  // Página nova: o cursor já começa no título, como no Notion.
  // biome-ignore lint/correctness/useExhaustiveDependencies: só quando o editor da página fica pronto
  useEffect(() => {
    if (!pagina.titulo && editor?.isEmpty) titulo.current?.focus()
  }, [editor])

  // biome-ignore lint/correctness/useExhaustiveDependencies: reajusta a altura do título quando o texto muda
  useLayoutEffect(() => {
    const el = titulo.current
    if (!el) return
    el.style.height = 'auto'
    el.style.height = `${el.scrollHeight}px`
  }, [pagina.titulo])

  const caminho = useMemo(() => {
    const lista: Pagina[] = []
    let p: Pagina | undefined = pagina
    while (p) {
      lista.unshift(p)
      const paiId: string | null = p.paiId
      p = paiId ? paginas.find((x) => x.id === paiId) : undefined
    }
    return lista
  }, [pagina, paginas])

  const IconeAtual = pagina.icone ? ICONES_PAGINA[pagina.icone] : null
  // Reage ao digitar: os modelos só aparecem enquanto a página está vazia.
  const vazia = useEditorState({ editor, selector: ({ editor: e }) => e?.isEmpty ?? false })

  function aplicarModelo(m: (typeof MODELOS_PAGINA)[number]) {
    atualizar(pagina.id, { titulo: pagina.titulo || m.titulo, icone: m.icone, capa: m.capa })
    editor?.commands.setContent(structuredClone(m.conteudo), { emitUpdate: true })
  }
  const acaoTopo = 'flex items-center gap-1.5 rounded px-1.5 py-1 text-sm text-slate-500 transition hover:bg-slate-100'

  return (
    <div className="flex min-h-0 min-w-0 flex-1 flex-col">
      <header className="flex h-10 shrink-0 items-center gap-1 px-2 text-sm">
        {!painelAberto && (
          <button type="button" aria-label="Abrir painel de páginas" title="Abrir painel" onClick={abrirPainel} className={acaoTopo}>
            <PanelLeft aria-hidden className="size-4" />
          </button>
        )}
        <nav aria-label="Caminho da página" className="flex min-w-0 flex-1 items-center gap-0.5 overflow-hidden">
          {caminho.map((p, i) => (
            <span key={p.id} className="flex min-w-0 items-center gap-0.5">
              {i > 0 && <ChevronRight aria-hidden className="size-3.5 shrink-0 text-slate-400" />}
              <button type="button" onClick={() => definirAtiva(p.id)} className="flex min-w-0 items-center gap-1.5 rounded px-1.5 py-0.5 hover:bg-slate-100">
                <IconePagina pagina={p} className="size-4 rounded-sm" />
                <span className="truncate">{p.titulo || 'Sem título'}</span>
              </button>
            </span>
          ))}
        </nav>
        <span className="hidden shrink-0 text-xs text-slate-500 sm:inline">{editadoHa(pagina.atualizadaEm)}</span>
        <button type="button"
          aria-label={pagina.favorita ? 'Remover dos favoritos' : 'Adicionar aos favoritos'}
          aria-pressed={pagina.favorita}
          title={pagina.favorita ? 'Remover dos favoritos' : 'Adicionar aos favoritos'}
          onClick={() => atualizar(pagina.id, { favorita: !pagina.favorita })}
          className={acaoTopo}
        >
          <Star aria-hidden className={`size-4 ${pagina.favorita ? 'fill-amber-400 text-amber-400' : ''}`} />
        </button>
      </header>

      <div className="min-h-0 flex-1 overflow-y-auto" onClick={() => setEscolhendo(null)}>
        {pagina.capa && CAPAS[pagina.capa] && (
          <div className="group relative h-36 w-full" style={{ background: CAPAS[pagina.capa] }}>
            <button type="button"
              onClick={(e) => {
                e.stopPropagation()
                setEscolhendo('capa')
              }}
              className="absolute right-3 top-3 hidden rounded bg-black/50 px-2 py-1 text-xs text-[#ffffff] group-hover:block"
            >
              Trocar capa
            </button>
          </div>
        )}

        <div className="mx-auto w-full max-w-3xl px-14 pb-32">
          <div className={`group/topo relative ${pagina.capa ? '' : 'pt-8'}`}>
            {IconeAtual && (
              <button type="button"
                aria-label="Trocar ícone"
                title="Trocar ícone"
                onClick={(e) => {
                  e.stopPropagation()
                  setEscolhendo('icone')
                }}
                className={`relative mb-2 block rounded-xl ring-4 ring-white transition hover:brightness-110 ${pagina.capa ? '-mt-8' : ''}`}
              >
                <IconePagina pagina={pagina} className="size-16 rounded-xl" />
              </button>
            )}

            <div className={`flex h-8 items-center gap-1 opacity-0 transition group-focus-within/topo:opacity-100 group-hover/topo:opacity-100 ${pagina.capa && !IconeAtual ? 'pt-2' : ''}`}>
              {!pagina.icone && (
                <button type="button"
                  className={acaoTopo}
                  onClick={(e) => {
                    e.stopPropagation()
                    setEscolhendo('icone')
                  }}
                >
                  <SmilePlus aria-hidden className="size-4" /> Adicionar ícone
                </button>
              )}
              {!pagina.capa && (
                <button type="button"
                  className={acaoTopo}
                  onClick={(e) => {
                    e.stopPropagation()
                    setEscolhendo('capa')
                  }}
                >
                  <ImagePlus aria-hidden className="size-4" /> Adicionar capa
                </button>
              )}
            </div>

            {escolhendo === 'icone' && (
              <div onClick={(e) => e.stopPropagation()} className="absolute left-0 top-full z-30 w-72 rounded-xl border border-slate-200 bg-white p-2 shadow-xl">
                <div className="grid grid-cols-8 gap-0.5">
                  {Object.entries(ICONES_PAGINA).map(([nome, Icone]) => (
                    <button type="button"
                      key={nome}
                      aria-label={`Ícone ${nome}`}
                      onClick={() => {
                        atualizar(pagina.id, { icone: nome })
                        setEscolhendo(null)
                      }}
                      className="flex size-8 items-center justify-center rounded text-slate-600 hover:bg-slate-100"
                    >
                      <Icone aria-hidden className="size-4" />
                    </button>
                  ))}
                </div>
                {pagina.icone && (
                  <button type="button"
                    onClick={() => {
                      atualizar(pagina.id, { icone: null })
                      setEscolhendo(null)
                    }}
                    className="mt-1 w-full rounded px-2 py-1 text-left text-xs text-slate-500 hover:bg-slate-100"
                  >
                    Remover ícone
                  </button>
                )}
              </div>
            )}
            {escolhendo === 'capa' && (
              <div onClick={(e) => e.stopPropagation()} className="absolute left-0 top-full z-30 w-72 rounded-xl border border-slate-200 bg-white p-2 shadow-xl">
                <div className="grid grid-cols-4 gap-1.5">
                  {Object.entries(CAPAS).map(([id, fundo]) => (
                    <button type="button"
                      key={id}
                      aria-label={`Capa ${id}`}
                      onClick={() => {
                        atualizar(pagina.id, { capa: id })
                        setEscolhendo(null)
                      }}
                      className="h-10 rounded"
                      style={{ background: fundo }}
                    />
                  ))}
                </div>
                {pagina.capa && (
                  <button type="button"
                    onClick={() => {
                      atualizar(pagina.id, { capa: null })
                      setEscolhendo(null)
                    }}
                    className="mt-1 w-full rounded px-2 py-1 text-left text-xs text-slate-500 hover:bg-slate-100"
                  >
                    Remover capa
                  </button>
                )}
              </div>
            )}

            <textarea
              ref={titulo}
              rows={1}
              aria-label="Título da página"
              value={pagina.titulo}
              onChange={(e) => atualizar(pagina.id, { titulo: e.target.value.replace(/\n/g, '') })}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault()
                  editor?.commands.setTextSelection(1)
                  editor?.view.focus()
                }
              }}
              placeholder="Sem título"
              className="w-full resize-none overflow-hidden bg-transparent text-4xl font-bold leading-tight outline-none placeholder:text-slate-300"
            />
          </div>

          {editor && (
            <>
              <BarraFormatacao editor={editor} />
              <AlcaBloco editor={editor} />
              <EditorContent editor={editor} className="mt-2" />
              {vazia && (
                <div className="mt-6">
                  <p className="mb-2 text-xs font-medium text-slate-500">Começar com um modelo</p>
                  <div className="grid gap-2 sm:grid-cols-3">
                    {MODELOS_PAGINA.map((m) => (
                      <button type="button"
                        key={m.id}
                        onClick={() => aplicarModelo(m)}
                        className="flex items-center gap-2.5 rounded-lg border border-slate-200 p-2.5 text-left transition hover:border-blue-500 hover:bg-blue-50"
                      >
                        <IconePagina pagina={m} className="size-8 rounded-lg" />
                        <span className="min-w-0">
                          <span className="block text-sm font-medium">{m.titulo}</span>
                          <span className="block truncate text-xs text-slate-500">{m.descricao}</span>
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
          {menu && <MenuComandos menu={menu} sel={sel} />}
        </div>
      </div>
    </div>
  )
}
