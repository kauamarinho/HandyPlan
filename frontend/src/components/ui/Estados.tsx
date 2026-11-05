import { AlertTriangle, CalendarDays } from 'lucide-react'
import type { ReactNode } from 'react'

export function Carregando({ texto = 'Carregando…' }: { texto?: string }) {
  return (
    <div className="flex flex-col items-center gap-3 py-16 text-slate-500" role="status">
      <span className="size-8 animate-spin rounded-full border-4 border-slate-200 border-t-brand-600" />
      <span className="text-sm">{texto}</span>
    </div>
  )
}

export function Vazio({
  icone = <CalendarDays className="size-9 text-slate-400" />,
  titulo,
  texto,
  acao,
}: {
  icone?: ReactNode
  titulo: string
  texto?: string
  acao?: ReactNode
}) {
  return (
    <div className="flex h-full min-h-32 flex-col items-center justify-center gap-1.5 px-4 py-6 text-center">
      <span aria-hidden className="mb-1 flex size-12 items-center justify-center rounded-2xl bg-slate-100 [&>svg]:size-6">
        {icone}
      </span>
      <h3 className="text-sm font-semibold">{titulo}</h3>
      {texto && <p className="max-w-xs text-xs text-slate-500">{texto}</p>}
      {acao && <div className="mt-3">{acao}</div>}
    </div>
  )
}

export function Erro({ mensagem, onTentar }: { mensagem?: string; onTentar?: () => void }) {
  return (
    <div
      className="flex flex-col items-center gap-2 rounded-2xl border border-red-200 bg-red-50 px-6 py-10 text-center"
      role="alert"
    >
      <AlertTriangle aria-hidden className="size-8 text-red-600" />
      <h3 className="font-semibold text-red-800">Não foi possível carregar</h3>
      <p className="text-sm text-red-700">
        {mensagem ?? 'Verifique sua conexão e tente novamente.'}
      </p>
      {onTentar && (
        <button type="button" className="btn-secondary mt-3" onClick={onTentar}>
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
          <p className="mt-0.5 text-sm text-slate-500 first-letter:uppercase">
            {subtitulo}
          </p>
        )}
      </div>
      {acao}
    </header>
  )
}
