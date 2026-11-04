import type { ReactNode } from 'react'

export function Carregando({ texto = 'Carregando…' }: { texto?: string }) {
  return (
    <div className="flex flex-col items-center gap-3 py-16 text-slate-500" role="status">
      <span className="size-8 animate-spin rounded-full border-4 border-slate-200 border-t-brand-600 dark:border-slate-700 dark:border-t-brand-400" />
      <span className="text-sm">{texto}</span>
    </div>
  )
}

export function Vazio({
  icone = '🗓️',
  titulo,
  texto,
  acao,
}: {
  icone?: string
  titulo: string
  texto?: string
  acao?: ReactNode
}) {
  return (
    <div className="card flex flex-col items-center gap-2 px-6 py-12 text-center">
      <span className="text-4xl" aria-hidden>
        {icone}
      </span>
      <h3 className="text-base font-semibold">{titulo}</h3>
      {texto && <p className="max-w-sm text-sm text-slate-500 dark:text-slate-400">{texto}</p>}
      {acao && <div className="mt-3">{acao}</div>}
    </div>
  )
}

export function Erro({ mensagem, onTentar }: { mensagem?: string; onTentar?: () => void }) {
  return (
    <div
      className="flex flex-col items-center gap-2 rounded-2xl border border-red-200 bg-red-50 px-6 py-10 text-center dark:border-red-900 dark:bg-red-950/40"
      role="alert"
    >
      <span className="text-3xl" aria-hidden>
        ⚠️
      </span>
      <h3 className="font-semibold text-red-800 dark:text-red-300">Não foi possível carregar</h3>
      <p className="text-sm text-red-700 dark:text-red-400">
        {mensagem ?? 'Verifique sua conexão e tente novamente.'}
      </p>
      {onTentar && (
        <button className="btn-secondary mt-3" onClick={onTentar}>
          Tentar novamente
        </button>
      )}
    </div>
  )
}

export function CabecalhoPagina({
  titulo,
  subtitulo,
  acao,
}: {
  titulo: string
  subtitulo?: string
  acao?: ReactNode
}) {
  return (
    <header className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">{titulo}</h1>
        {subtitulo && (
          <p className="mt-0.5 text-sm text-slate-500 first-letter:uppercase dark:text-slate-400">
            {subtitulo}
          </p>
        )}
      </div>
      {acao}
    </header>
  )
}
