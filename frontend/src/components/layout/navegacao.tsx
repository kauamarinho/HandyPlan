import { ChartColumn, ChartLine, ChartPie, ChartScatter, Compass, Gauge, Hand, House, LayoutDashboard, Megaphone, Rocket, Settings, type LucideIcon } from 'lucide-react'
import type { ChaveTexto } from '../../lib/i18n'
import type { NomeRota, Rota } from '../../lib/rota'

interface Link {
  rota: NomeRota
  param?: string
  /** Texto traduzido (chave do i18n) ou fixo */
  chave?: ChaveTexto
  rotulo?: string
  Icone: LucideIcon
}

/** Páginas principais, na ordem em que aparecem na barra lateral, no topo e na busca. */
export const PAGINAS: Link[] = [
  { rota: 'inicio', chave: 'inicio', Icone: House },
  { rota: 'novidades', chave: 'novidades', Icone: Megaphone },
  { rota: 'roadmap', chave: 'roadmap', Icone: Compass },
  // Aparência e Cores falavam da mesma coisa: fica só a Aparência, entre as páginas principais
  { rota: 'aparencia', chave: 'aparencia', Icone: Settings },
  { rota: 'handy', rotulo: 'Handy', Icone: Hand },
]

/** Página de divulgação que mora no grupo "Programação" dos componentes (não é um widget). */
export const ACELERADEV: Link = { rota: 'aceleradev', rotulo: 'AceleraDev', Icone: Rocket }

export const GRAFICOS: Link[] = [
  { rota: 'graficos', chave: 'visaoGeral', Icone: LayoutDashboard },
  { rota: 'graficos', param: 'barras', rotulo: 'Barras', Icone: ChartColumn },
  { rota: 'graficos', param: 'linhas', rotulo: 'Linhas', Icone: ChartLine },
  { rota: 'graficos', param: 'rosca', rotulo: 'Rosca', Icone: ChartPie },
  { rota: 'graficos', param: 'dispersao', rotulo: 'Dispersão', Icone: ChartScatter },
  { rota: 'graficos', param: 'indicadores', rotulo: 'Indicadores', Icone: Gauge },
]

export const naRota = (l: Link, r: Rota) => l.rota === r.nome && (l.param ?? undefined) === (r.param ?? undefined)

/** Painel flutuante: barra lateral, barra do topo e painel principal. */
export const PAINEL = 'rounded-[20px] border border-slate-200 shadow-[var(--shell-sombra)]'

/** Botão que abre a busca (Ctrl K): parece um campo, mas é um botão. */
export function BotaoBusca({ rotulo, onClick, compacto = false, className = '' }: { rotulo: string; onClick: () => void; compacto?: boolean; className?: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={rotulo}
      aria-keyshortcuts="Control+K Meta+K"
      title={compacto ? rotulo : undefined}
      className={`flex h-10 items-center gap-2.5 overflow-hidden rounded-xl border border-slate-300 text-sm font-bold text-slate-700 transition hover:border-slate-400 hover:text-slate-900 ${
        compacto ? 'w-10 justify-center' : 'px-3'
      } ${className}`}
    >
      <Lupa />
      {!compacto && (
        <>
          <span className="min-w-0 flex-1 truncate text-left">{rotulo}</span>
          <span aria-hidden className="flex gap-[3px]">
            <Tecla>Ctrl</Tecla>
            <Tecla>K</Tecla>
          </span>
        </>
      )}
    </button>
  )
}

function Lupa() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="size-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-3.5-3.5" />
    </svg>
  )
}

export function Tecla({ children }: { children: React.ReactNode }) {
  return (
    <kbd className="flex h-5 min-w-5 items-center justify-center rounded-md border border-slate-300 bg-slate-900/5 px-1 font-sans text-[10px] font-medium text-slate-500">
      {children}
    </kbd>
  )
}
