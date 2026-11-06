import * as DropdownMenu from '@radix-ui/react-dropdown-menu'
import * as Popover from '@radix-ui/react-popover'
import { useMemo, useRef, useState, type PointerEvent as ReactPointerEvent, type ReactNode } from 'react'
import { toast } from 'sonner'
import {
  BookOpen, Briefcase, Calendar, ChevronRight, Code, Dumbbell, File, FileText, Flag, Folder, GraduationCap, Heart, Home,
  Lightbulb, List, ListTodo, Map as Mapa, Music, PanelLeft, Pencil, Plus, Rocket, Search, ShoppingCart, Smile, Sparkles, Star,
  Target, Trash2, Wallet, Copy, MoreHorizontal, PenLine, Undo2, type LucideIcon,
} from 'lucide-react'
import { NotasEditor } from './NotasEditor'
import { ativa, useNotasStore, type Pagina } from '../stores/notasStore'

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

/** Largura do painel lateral: arrastável (como no Notion), lembrada no aparelho. */
const LARGURA = { padrao: 224, min: 180, max: 480, chave: 'handyplan-notas-largura' }

function larguraSalva(): number {
  try {
    const v = Number(localStorage.getItem(LARGURA.chave))
    return v >= LARGURA.min && v <= LARGURA.max ? v : LARGURA.padrao
  } catch {
    return LARGURA.padrao
  }
}

/** Anotações no estilo do Notion: árvore de páginas à esquerda e editor de blocos à direita. */
export function Notas({ className = '' }: { className?: string }) {
  const todas = useNotasStore((s) => s.paginas)
  const ativaId = useNotasStore((s) => s.ativaId)
  const novaPagina = useNotasStore((s) => s.novaPagina)
  const [lateral, setLateral] = useState(true)
  const [busca, setBusca] = useState('')
  const [largura, setLargura] = useState(larguraSalva)
  const [arrastando, setArrastando] = useState(false)
  const secao = useRef<HTMLElement>(null)
  const paginas = useMemo(() => todas.filter(ativa), [todas])
  const pagina = paginas.find((p) => p.id === ativaId) ?? paginas[0]

  const encontrados = useMemo(() => {
    const q = busca.trim().toLowerCase()
    return q ? paginas.filter((p) => (p.titulo || 'sem título').toLowerCase().includes(q)) : null
  }, [busca, paginas])
  const favoritas = paginas.filter((p) => p.favorita)

  function definirLargura(px: number) {
    // Nunca mais que 60% do widget, para o editor continuar usável
    const maximo = Math.min(LARGURA.max, (secao.current?.clientWidth ?? 1000) * 0.6)
    const v = Math.round(Math.min(maximo, Math.max(LARGURA.min, px)))
    setLargura(v)
    try {
      localStorage.setItem(LARGURA.chave, String(v))
    } catch {
      // sem localStorage a largura vale só nesta sessão
    }
  }

  function iniciarArraste(e: ReactPointerEvent) {
    if (e.button !== 0) return
    e.preventDefault()
    const x0 = e.clientX
    const l0 = largura
    setArrastando(true)
    const mover = (ev: PointerEvent) => definirLargura(l0 + ev.clientX - x0)
    const fim = () => {
      setArrastando(false)
      window.removeEventListener('pointermove', mover)
      window.removeEventListener('pointerup', fim)
      window.removeEventListener('pointercancel', fim)
    }
    window.addEventListener('pointermove', mover)
    window.addEventListener('pointerup', fim)
    window.addEventListener('pointercancel', fim)
  }

  return (
    <section ref={secao} className={`card flex min-h-0 overflow-hidden ${arrastando ? 'cursor-col-resize select-none' : ''} ${className}`}>
      {lateral && (
        <aside
          style={{ width: largura }}
          className="relative flex shrink-0 flex-col gap-1 border-r border-slate-200 bg-slate-50 p-2 text-sm"
        >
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
                  <Item key={p.id} pagina={p} ativa={p.id === pagina.id} nivel={0} />
                ))}
              </ul>
            ) : (
              <>
                {favoritas.length > 0 && (
                  <>
                    <Secao>Favoritas</Secao>
                    <ul className="mb-2">
                      {favoritas.map((p) => (
                        <Item key={p.id} pagina={p} ativa={p.id === pagina.id} nivel={0} />
                      ))}
                    </ul>
                  </>
                )}
                <Secao>Páginas</Secao>
                <Arvore paiId={null} nivel={0} ativaId={pagina.id} />
              </>
            )}
          </div>

          <button
            type="button"
            onClick={() => novaPagina()}
            className="flex items-center gap-2 rounded-md px-2 py-1.5 text-slate-600 transition hover:bg-slate-100"
          >
            <Plus aria-hidden className="size-4" /> Nova página
          </button>
          <Lixeira />

          {/* Alça para ajustar a largura: arraste (ou setas, com foco); duplo clique volta ao padrão */}
          <div
            role="separator"
            aria-orientation="vertical"
            aria-label="Largura do painel de páginas"
            aria-valuemin={LARGURA.min}
            aria-valuemax={LARGURA.max}
            aria-valuenow={largura}
            tabIndex={0}
            title="Arraste para ajustar a largura (duplo clique: tamanho padrão)"
            onPointerDown={iniciarArraste}
            onDoubleClick={() => definirLargura(LARGURA.padrao)}
            onKeyDown={(e) => {
              if (e.key === 'ArrowLeft') definirLargura(largura - 16)
              if (e.key === 'ArrowRight') definirLargura(largura + 16)
            }}
            className="group/alca absolute inset-y-0 -right-1.5 z-10 w-3 cursor-col-resize touch-none outline-none"
          >
            <span
              className={`absolute inset-y-0 left-1/2 w-0.5 -translate-x-1/2 transition-colors ${
                arrastando ? 'bg-brand-500' : 'bg-transparent group-hover/alca:bg-brand-400 group-focus-visible/alca:bg-brand-500'
              }`}
            />
          </div>
        </aside>
      )}

      <NotasEditor key={pagina.id} pagina={pagina} painelAberto={lateral} abrirPainel={() => setLateral(true)} />
    </section>
  )
}

function Secao({ children }: { children: ReactNode }) {
  return <p className="px-2 pb-0.5 pt-2 text-xs font-medium text-slate-500">{children}</p>
}

function BotaoLinha({ rotulo, onClick, children }: { rotulo: string; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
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

function Arvore(props: { paiId: string | null; nivel: number; ativaId: string }) {
  const todas = useNotasStore((s) => s.paginas)
  const filhas = todas.filter((p) => p.paiId === props.paiId && ativa(p))
  if (filhas.length === 0) return null
  return (
    <ul>
      {filhas.map((p) => (
        <Item key={p.id} pagina={p} ativa={p.id === props.ativaId} nivel={props.nivel} ativaId={props.ativaId} comFilhas />
      ))}
    </ul>
  )
}

const formatoEdicao = new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })

function Item(props: { pagina: Pagina; ativa: boolean; nivel: number; ativaId?: string; comFilhas?: boolean }) {
  const { pagina: p, ativa: atual, nivel, comFilhas } = props
  const definirAtiva = useNotasStore((s) => s.definirAtiva)
  const novaPagina = useNotasStore((s) => s.novaPagina)
  const temFilhas = useNotasStore((s) => s.paginas.some((x) => x.paiId === p.id && ativa(x)))
  const [aberta, setAberta] = useState(true)
  const [menu, setMenu] = useState(false)
  const [renomeando, setRenomeando] = useState(false)

  function paraLixeira() {
    const { moverParaLixeira, restaurar } = useNotasStore.getState()
    moverParaLixeira(p.id)
    toast(`"${p.titulo || 'Sem título'}" foi para a lixeira`, {
      action: { label: 'Desfazer', onClick: () => restaurar(p.id) },
    })
  }

  return (
    <li>
      <div
        onContextMenu={(e) => {
          // Clique direito abre o mesmo menu, como no Notion
          e.preventDefault()
          setMenu(true)
        }}
        className={`group flex items-center gap-0.5 rounded-md py-1 pr-1 transition ${atual ? 'bg-slate-200 font-medium' : 'text-slate-700 hover:bg-slate-100'}`}
        style={{ paddingLeft: 4 + nivel * 14 }}
      >
        {comFilhas ? (
          <button
            type="button"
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
        {renomeando ? (
          <span className="flex min-w-0 flex-1 items-center gap-1.5">
            <IconePagina pagina={p} />
            <input
              aria-label="Novo nome da página"
              // biome-ignore lint/a11y/noAutofocus: o campo aparece porque a pessoa pediu para renomear
              autoFocus
              defaultValue={p.titulo}
              onFocus={(e) => e.target.select()}
              onBlur={(e) => {
                useNotasStore.getState().atualizar(p.id, { titulo: e.target.value.trim() })
                setRenomeando(false)
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') e.currentTarget.blur()
                if (e.key === 'Escape') {
                  e.currentTarget.value = p.titulo
                  e.currentTarget.blur()
                }
              }}
              maxLength={120}
              className="min-w-0 flex-1 rounded border border-brand-500 bg-white px-1 py-0 text-sm outline-none"
            />
          </span>
        ) : (
          <button type="button" onClick={() => definirAtiva(p.id)} className="flex min-w-0 flex-1 items-center gap-1.5 text-left">
            <IconePagina pagina={p} />
            <span className="truncate">{p.titulo || 'Sem título'}</span>
            {p.favorita && <Star aria-label="Favorita" className="size-3 shrink-0 fill-amber-400 text-amber-400" />}
          </button>
        )}
        <span className={`shrink-0 items-center gap-0.5 group-focus-within:flex group-hover:flex ${menu ? 'flex' : 'hidden'}`}>
          <DropdownMenu.Root open={menu} onOpenChange={setMenu} modal={false}>
            <DropdownMenu.Trigger asChild>
              <button
                type="button"
                aria-label={`Opções de "${p.titulo || 'Sem título'}"`}
                title="Opções"
                className="flex size-5 shrink-0 items-center justify-center rounded text-slate-500 transition hover:bg-slate-200 hover:text-slate-900 data-[state=open]:bg-slate-200"
              >
                <MoreHorizontal aria-hidden className="size-3.5" />
              </button>
            </DropdownMenu.Trigger>
            <DropdownMenu.Portal>
              <DropdownMenu.Content
                align="start"
                side="right"
                sideOffset={6}
                collisionPadding={12}
                className="surgir z-[60] w-56 rounded-xl border border-slate-200 bg-white p-1 text-sm shadow-2xl shadow-slate-900/15"
              >
                <DropdownMenu.Label className="px-2 pb-1 pt-1.5 text-[11px] font-medium text-slate-500">Página</DropdownMenu.Label>
                <OpcaoMenu icone={<Star className={p.favorita ? 'fill-amber-400 text-amber-400' : ''} />} onSelect={() => useNotasStore.getState().alternarFavorita(p.id)}>
                  {p.favorita ? 'Remover dos favoritos' : 'Favoritar'}
                </OpcaoMenu>
                <DropdownMenu.Separator className="my-1 h-px bg-slate-200" />
                <OpcaoMenu icone={<Copy />} onSelect={() => useNotasStore.getState().duplicar(p.id)}>
                  Duplicar
                </OpcaoMenu>
                <OpcaoMenu icone={<PenLine />} onSelect={() => setTimeout(() => setRenomeando(true), 0)}>
                  Renomear
                </OpcaoMenu>
                <OpcaoMenu icone={<Trash2 />} perigo onSelect={paraLixeira}>
                  Mover para a lixeira
                </OpcaoMenu>
                <DropdownMenu.Separator className="my-1 h-px bg-slate-200" />
                <p className="px-2 pb-1.5 pt-0.5 text-[11px] leading-snug text-slate-500">
                  Última edição
                  <br />
                  <span className="text-slate-600">{formatoEdicao.format(p.atualizadaEm)}</span>
                </p>
              </DropdownMenu.Content>
            </DropdownMenu.Portal>
          </DropdownMenu.Root>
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
      {comFilhas && aberta && <Arvore paiId={p.id} nivel={nivel + 1} ativaId={props.ativaId ?? ''} />}
    </li>
  )
}

function OpcaoMenu({ icone, onSelect, perigo = false, children }: { icone: ReactNode; onSelect: () => void; perigo?: boolean; children: ReactNode }) {
  return (
    <DropdownMenu.Item
      onSelect={onSelect}
      className={`flex cursor-pointer select-none items-center gap-2.5 rounded-lg px-2 py-1.5 outline-none transition-colors data-[highlighted]:bg-slate-100 ${
        perigo ? 'text-red-500 data-[highlighted]:bg-red-500/10' : 'text-slate-700'
      }`}
    >
      <span aria-hidden className="flex text-slate-500 [&>svg]:size-4">
        {icone}
      </span>
      {children}
    </DropdownMenu.Item>
  )
}

/** Páginas na lixeira: restaurar ou excluir de vez (com confirmação no próprio botão). */
function Lixeira() {
  const todas = useNotasStore((s) => s.paginas)
  // Só as "raízes" da lixeira: subpáginas de uma página na lixeira voltam junto com ela
  const naLixeira = useMemo(
    () => todas.filter((p) => p.naLixeira && !todas.some((x) => x.id === p.paiId && x.naLixeira)),
    [todas],
  )
  const [confirmando, setConfirmando] = useState<string | null>(null)
  const { restaurar, excluirPagina } = useNotasStore.getState()
  return (
    <Popover.Root onOpenChange={() => setConfirmando(null)}>
      <Popover.Trigger
        type="button"
        className="flex items-center gap-2 rounded-md px-2 py-1.5 text-slate-600 transition hover:bg-slate-100 data-[state=open]:bg-slate-100"
      >
        <Trash2 aria-hidden className="size-4" /> Lixeira
        {naLixeira.length > 0 && <span className="ml-auto rounded-full bg-slate-200 px-1.5 text-[10px] font-semibold tabular-nums">{naLixeira.length}</span>}
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          side="right"
          align="end"
          sideOffset={8}
          collisionPadding={12}
          className="surgir z-[60] w-72 rounded-xl border border-slate-200 bg-white p-2 text-sm shadow-2xl shadow-slate-900/15"
        >
          <p className="px-1 pb-1 text-xs font-medium text-slate-500">Lixeira</p>
          {naLixeira.length === 0 ? (
            <p className="px-1 py-4 text-center text-xs text-slate-500">A lixeira está vazia.</p>
          ) : (
            <ul className="max-h-64 overflow-y-auto">
              {naLixeira.map((p) => (
                <li key={p.id} className="group flex items-center gap-1.5 rounded-lg px-1 py-1 hover:bg-slate-50">
                  <IconePagina pagina={p} />
                  <span className="min-w-0 flex-1 truncate">{p.titulo || 'Sem título'}</span>
                  <button
                    type="button"
                    onClick={() => restaurar(p.id)}
                    title="Restaurar"
                    aria-label={`Restaurar "${p.titulo || 'Sem título'}"`}
                    className="flex size-6 items-center justify-center rounded text-slate-500 hover:bg-slate-200 hover:text-slate-900"
                  >
                    <Undo2 aria-hidden className="size-3.5" />
                  </button>
                  {confirmando === p.id ? (
                    <button
                      type="button"
                      // biome-ignore lint/a11y/noAutofocus: o foco vai para a confirmação que acabou de aparecer
                      autoFocus
                      onBlur={() => setConfirmando(null)}
                      onClick={() => {
                        excluirPagina(p.id)
                        setConfirmando(null)
                      }}
                      className="rounded-md bg-red-600 px-2 py-0.5 text-[11px] font-semibold text-[#ffffff] hover:bg-red-700"
                    >
                      Excluir?
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmando(p.id)}
                      title="Excluir para sempre"
                      aria-label={`Excluir "${p.titulo || 'Sem título'}" para sempre`}
                      className="flex size-6 items-center justify-center rounded text-slate-500 hover:bg-red-500/10 hover:text-red-500"
                    >
                      <Trash2 aria-hidden className="size-3.5" />
                    </button>
                  )}
                </li>
              ))}
            </ul>
          )}
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  )
}
