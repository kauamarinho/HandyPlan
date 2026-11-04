import type { ReactNode } from 'react'

interface Props {
  icone: string
  titulo: string
  subtitulo?: string
  /** Controles à direita do cabeçalho */
  acao?: ReactNode
  /** Rodapé fixo (ex.: "Adicionar tarefa") */
  rodape?: ReactNode
  className?: string
  children: ReactNode
}

/** Moldura padrão dos widgets do painel. */
export function Widget({ icone, titulo, subtitulo, acao, rodape, className = '', children }: Props) {
  return (
    <section className={`card flex min-h-0 flex-col overflow-hidden ${className}`}>
      <header className="flex items-start justify-between gap-2 px-4 pb-2 pt-3.5">
        <div className="min-w-0">
          <h2 className="flex items-center gap-2 text-sm font-semibold">
            <span aria-hidden className="text-base opacity-80">
              {icone}
            </span>
            {titulo}
          </h2>
          {subtitulo && <p className="mt-0.5 truncate pl-7 text-xs text-slate-500">{subtitulo}</p>}
        </div>
        {acao && <div className="flex shrink-0 items-center gap-1">{acao}</div>}
      </header>
      <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-3">{children}</div>
      {rodape && <footer className="border-t border-slate-200 px-2 py-1.5 dark:border-slate-800">{rodape}</footer>}
    </section>
  )
}

export function BotaoAdicionar({ rotulo, onClick }: { rotulo: string; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-xs text-slate-500 transition hover:bg-slate-100 hover:text-slate-800 dark:hover:bg-slate-800 dark:hover:text-slate-200"
    >
      <span aria-hidden>+</span> {rotulo}
    </button>
  )
}

export function BotaoIcone(props: { rotulo: string; onClick: () => void; children: ReactNode }) {
  return (
    <button
      onClick={props.onClick}
      aria-label={props.rotulo}
      title={props.rotulo}
      className="flex size-7 items-center justify-center rounded-lg text-sm text-slate-500 transition hover:bg-slate-100 hover:text-slate-800 dark:hover:bg-slate-800 dark:hover:text-slate-200"
    >
      {props.children}
    </button>
  )
}
