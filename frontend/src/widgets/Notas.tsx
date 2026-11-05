import { useMemo, useState, type ReactNode } from 'react'
import {
  BookOpen, Briefcase, Calendar, ChevronRight, Code, Dumbbell, File, FileText, Flag, Folder, GraduationCap, Heart, Home,
  Lightbulb, List, ListTodo, Map as Mapa, Music, PanelLeft, Pencil, Plus, Rocket, Search, ShoppingCart, Smile, Sparkles, Star,
  Target, Trash2, Wallet, type LucideIcon,
} from 'lucide-react'
import { Modal } from '../components/ui/Modal'
import { NotasEditor } from './NotasEditor'
import { comDescendentes, useNotasStore, type Pagina } from '../stores/notasStore'

export const ICONES_PAGINA: Record<string, LucideIcon> = {
  FileText, BookOpen, Briefcase, Calendar, Code, Dumbbell, Flag, Folder, GraduationCap, Heart, Home, Lightbulb, List, ListTodo,
  Mapa, Music, Pencil, Rocket, ShoppingCart, Smile, Sparkles, Star, Target, Wallet,
}

export const CAPAS: Record<string, string> = {
  azul: 'linear-gradient(120deg, #1d4ed8, #60a5fa)',
  ceu: 'linear-gradient(120deg, #0ea5e9, #a5f3fc)',
  indigo: 'linear-gradient(120deg, #312e81, #818cf8)',
  verde: 'linear-gradient(120deg, #047857, #6ee7b7)',
  por: 'linear-gradient(120deg, #c2410c, #fbbf24)',
  rosa: 'linear-gradient(120deg, #be185d, #f9a8d4)',
  grafite: 'linear-gradient(120deg, #1f2937, #6b7280)',
}

/** Ícone branco sobre o fundo da página. */
export function IconePagina({ pagina, className = 'size-5 rounded' }: { pagina: Pick<Pagina, 'icone' | 'capa'>; className?: string }) {
  const Icone = (pagina.icone && ICONES_PAGINA[pagina.icone]) || File
  return (
    <span
      aria-hidden
      className={`flex shrink-0 items-center justify-center text-[#ffffff] [&>svg]:size-[68%] ${className}`}
      style={{ background: (pagina.capa && CAPAS[pagina.capa]) || CAPAS.azul }}
    >
      <Icone />
    </span>
  )
}

/** Anotações no estilo do Notion: árvore de páginas à esquerda e editor de blocos à direita. */
export function Notas({ className = '' }: { className?: string }) {
  const paginas = useNotasStore((s) => s.paginas)
  const ativaId = useNotasStore((s) => s.ativaId)
  const novaPagina = useNotasStore((s) => s.novaPagina)
  const excluirPagina = useNotasStore((s) => s.excluirPagina)
  const [lateral, setLateral] = useState(true)
  const [busca, setBusca] = useState('')
  const [excluindo, setExcluindo] = useState<Pagina | null>(null)
  const pagina = paginas.find((p) => p.id === ativaId) ?? paginas[0]

  const encontrados = useMemo(() => {
    const q = busca.trim().toLowerCase()
    return q ? paginas.filter((p) => (p.titulo || 'sem título').toLowerCase().includes(q)) : null
  }, [busca, paginas])
  const favoritas = paginas.filter((p) => p.favorita)
  const nSub = excluindo ? comDescendentes(paginas, excluindo.id).size - 1 : 0

  return (
    <section className={`card flex min-h-0 overflow-hidden ${className}`}>
      {lateral && (
        <aside className="flex w-56 shrink-0 flex-col gap-1 border-r border-slate-200 bg-slate-50 p-2 text-sm">
          <div className="flex items-center gap-1">
            <label className="flex min-w-0 flex-1 items-center gap-1.5 rounded-md px-1.5 py-1 text-slate-500 focus-within:bg-slate-100">
              <Search aria-hidden className="size-3.5 shrink-0" />
              <input
                aria-label="Buscar páginas"
                value={busca}
                onChange={(e) => setBusca(e.target.value)}
                placeholder="Buscar"
                className="w-full min-w-0 bg-transparent text-sm outline-none placeholder:text-slate-400"
              />
            </label>
            <BotaoLinha rotulo="Recolher painel" onClick={() => setLateral(false)}>
              <PanelLeft className="size-4" />
            </BotaoLinha>
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto">
            {encontrados ? (
              <ul>
                {encontrados.length === 0 && <li className="px-2 py-1 text-xs text-slate-500">Nada encontrado</li>}
                {encontrados.map((p) => (
                  <Item key={p.id} pagina={p} ativa={p.id === pagina.id} nivel={0} aoExcluir={setExcluindo} />
                ))}
              </ul>
            ) : (
              <>
                {favoritas.length > 0 && (
                  <>
                    <Secao>Favoritas</Secao>
                    <ul className="mb-2">
                      {favoritas.map((p) => (
                        <Item key={p.id} pagina={p} ativa={p.id === pagina.id} nivel={0} aoExcluir={setExcluindo} />
                      ))}
                    </ul>
                  </>
                )}
                <Secao>Páginas</Secao>
                <Arvore paiId={null} nivel={0} ativaId={pagina.id} aoExcluir={setExcluindo} />
              </>
            )}
          </div>

          <button type="button"
            onClick={() => novaPagina()}
            className="flex items-center gap-2 rounded-md px-2 py-1.5 text-slate-600 transition hover:bg-slate-100"
          >
            <Plus aria-hidden className="size-4" /> Nova página
          </button>
        </aside>
      )}

      <NotasEditor
        key={pagina.id}
        pagina={pagina}
        painelAberto={lateral}
        abrirPainel={() => setLateral(true)}
      />

      <Modal aberto={excluindo !== null} titulo="Excluir página" onFechar={() => setExcluindo(null)}>
        <div className="space-y-4">
          <p className="text-sm">
            Excluir <strong>“{excluindo?.titulo || 'Sem título'}”</strong>
            {nSub > 0 && ` e ${nSub === 1 ? 'a subpágina dela' : `as ${nSub} subpáginas dela`}`}? Isso não pode ser desfeito.
          </p>
          <div className="flex justify-end gap-2">
            <button type="button" className="btn-secondary" onClick={() => setExcluindo(null)}>
              Cancelar
            </button>
            <button type="button"
              className="btn-danger"
              onClick={() => {
                if (excluindo) excluirPagina(excluindo.id)
                setExcluindo(null)
              }}
            >
              Excluir
            </button>
          </div>
        </div>
      </Modal>
    </section>
  )
}

function Secao({ children }: { children: ReactNode }) {
  return <p className="px-2 pb-0.5 pt-2 text-xs font-medium text-slate-500">{children}</p>
}

function BotaoLinha({ rotulo, onClick, children }: { rotulo: string; onClick: () => void; children: ReactNode }) {
  return (
    <button type="button"
      aria-label={rotulo}
      title={rotulo}
      onClick={(e) => {
        e.stopPropagation()
        onClick()
      }}
      className="flex size-5 shrink-0 items-center justify-center rounded text-slate-500 transition hover:bg-slate-200 hover:text-slate-900"
    >
      {children}
    </button>
  )
}

function Arvore(props: { paiId: string | null; nivel: number; ativaId: string; aoExcluir: (p: Pagina) => void }) {
  const paginas = useNotasStore((s) => s.paginas)
  const filhas = paginas.filter((p) => p.paiId === props.paiId)
  if (filhas.length === 0) return null
  return (
    <ul>
      {filhas.map((p) => (
        <Item key={p.id} pagina={p} ativa={p.id === props.ativaId} nivel={props.nivel} ativaId={props.ativaId} aoExcluir={props.aoExcluir} comFilhas />
      ))}
    </ul>
  )
}

function Item(props: {
  pagina: Pagina
  ativa: boolean
  nivel: number
  ativaId?: string
  comFilhas?: boolean
  aoExcluir: (p: Pagina) => void
}) {
  const { pagina: p, ativa, nivel, comFilhas } = props
  const definirAtiva = useNotasStore((s) => s.definirAtiva)
  const novaPagina = useNotasStore((s) => s.novaPagina)
  const temFilhas = useNotasStore((s) => s.paginas.some((x) => x.paiId === p.id))
  const [aberta, setAberta] = useState(true)

  return (
    <li>
      <div
        className={`group flex items-center gap-0.5 rounded-md py-1 pr-1 transition ${ativa ? 'bg-slate-200 font-medium' : 'text-slate-700 hover:bg-slate-100'}`}
        style={{ paddingLeft: 4 + nivel * 14 }}
      >
        {comFilhas ? (
          <button type="button"
            aria-label={aberta ? 'Recolher' : 'Expandir'}
            aria-expanded={aberta}
            onClick={() => setAberta(!aberta)}
            className={`flex size-4 shrink-0 items-center justify-center rounded text-slate-400 hover:bg-slate-200 ${temFilhas ? '' : 'invisible'}`}
          >
            <ChevronRight aria-hidden className={`size-3.5 transition-transform ${aberta ? 'rotate-90' : ''}`} />
          </button>
        ) : (
          <span className="w-1" />
        )}
        <button type="button" onClick={() => definirAtiva(p.id)} className="flex min-w-0 flex-1 items-center gap-1.5 text-left">
          <IconePagina pagina={p} />
          <span className="truncate">{p.titulo || 'Sem título'}</span>
        </button>
        <span className="hidden shrink-0 items-center gap-0.5 group-focus-within:flex group-hover:flex">
          <BotaoLinha rotulo="Excluir página" onClick={() => props.aoExcluir(p)}>
            <Trash2 className="size-3.5" />
          </BotaoLinha>
          <BotaoLinha
            rotulo="Adicionar subpágina"
            onClick={() => {
              setAberta(true)
              novaPagina(p.id)
            }}
          >
            <Plus className="size-3.5" />
          </BotaoLinha>
        </span>
      </div>
      {comFilhas && aberta && <Arvore paiId={p.id} nivel={nivel + 1} ativaId={props.ativaId ?? ''} aoExcluir={props.aoExcluir} />}
    </li>
  )
}
