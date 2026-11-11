import { Plus } from 'lucide-react'
import type { ReactNode } from 'react'

interface Props {
  /** Ícone (SVG), dimensionado pela moldura */
  icone: ReactNode
  titulo: string
  subtitulo?: string
  /** Controles à direita do cabeçalho */
  acao?: ReactNode
  /** Rodapé fixo (ex.: "Adicionar tarefa") */
  rodape?: ReactNode
  className?: string
  /** Corpo em coluna flex, sem rolagem: o conteúdo decide como preencher a altura */
  preencher?: boolean
  children: ReactNode
}

/** Moldura padrão dos widgets do painel. */
export function Widget({ icone, titulo, subtitulo, acao, rodape, className = '', preencher = false, children }: Props) {
  return (
    <section className={`card @container flex min-h-0 flex-col overflow-hidden ${className}`}>
      {/* Sem espaço, os controles descem para a linha de baixo em vez de cobrir o título */}
      <header className="flex flex-wrap items-start justify-between gap-x-2 gap-y-1.5 px-4 pb-2 pt-3.5 @max-[280px]:px-3">
        <div className="min-w-0 flex-1 basis-32">
          <h2 className="flex min-w-0 items-center gap-2 font-serif text-[1.0625rem] leading-6">
            <span aria-hidden className="flex size-5 items-center justify-center text-slate-500 [&>svg]:size-4">
              {icone}
            </span>
            <span className="min-w-0 truncate">{titulo}</span>
          </h2>
          {subtitulo && <p className="mt-0.5 truncate pl-7 text-xs text-slate-500">{subtitulo}</p>}
        </div>
        {acao && <div className="flex max-w-full flex-wrap items-center gap-1">{acao}</div>}
      </header>
      <div className={`min-h-0 flex-1 px-4 pb-3 @max-[280px]:px-3 ${preencher ? 'flex flex-col overflow-hidden' : 'overflow-y-auto'}`}>{children}</div>
      {rodape && <footer className="border-t border-slate-200 px-2 py-1.5">{rodape}</footer>}
    </section>
  )
}

export function BotaoAdicionar({ rotulo, onClick }: { rotulo: string; onClick: () => void }) {
  return (
    <button type="button"
      onClick={onClick}
      className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-xs text-slate-500 transition hover:bg-slate-100 hover:text-slate-800"
    >
      <Plus aria-hidden className="size-3.5" /> {rotulo}
    </button>
  )
}

export function BotaoIcone(props: { rotulo: string; onClick: () => void; children: ReactNode }) {
  return (
    <button type="button"
      onClick={props.onClick}
      aria-label={props.rotulo}
      title={props.rotulo}
      className="flex size-7 items-center justify-center rounded-lg text-sm text-slate-500 transition hover:bg-slate-100 hover:text-slate-800"
    >
      {props.children}
    </button>
  )
}
